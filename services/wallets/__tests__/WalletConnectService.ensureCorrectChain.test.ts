import { describe, it, expect, vi } from "vitest";

// ── Mock heavy external dependencies so the module loads in a plain Node env ──

vi.mock("@reown/appkit/react", () => ({}));

vi.mock("@reown/appkit/networks", () => ({
  mainnet: { id: 1, chainNamespace: "eip155", name: "Ethereum" },
  arbitrum: { id: 42161, chainNamespace: "eip155", name: "Arbitrum" },
  polygon: { id: 137, chainNamespace: "eip155", name: "Polygon" },
  optimism: { id: 10, chainNamespace: "eip155", name: "Optimism" },
  bsc: { id: 56, chainNamespace: "eip155", name: "BSC" },
  base: { id: 8453, chainNamespace: "eip155", name: "Base" },
  avalanche: { id: 43114, chainNamespace: "eip155", name: "Avalanche" },
  gnosis: { id: 100, chainNamespace: "eip155", name: "Gnosis" },
  aurora: { id: 1313161554, chainNamespace: "eip155", name: "Aurora" },
  fantom: { id: 250, chainNamespace: "eip155", name: "Fantom" },
  kaia: { id: 8217, chainNamespace: "eip155", name: "Kaia" },
  zksync: { id: 324, chainNamespace: "eip155", name: "ZkSync" },
  solana: { id: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp", chainNamespace: "solana", name: "Solana" },
}));

vi.mock("@solana/web3.js", () => ({
  Connection: class {
    getLatestBlockhash = vi.fn();
    sendRawTransaction = vi.fn();
    confirmTransaction = vi.fn();
  },
  PublicKey: class {
    constructor(_k: string) {}
  },
  Transaction: class {
    add = vi.fn();
    serialize = vi.fn(() => Buffer.alloc(0));
  },
  VersionedTransaction: { deserialize: vi.fn() },
  SystemProgram: { transfer: vi.fn() },
  TransactionInstruction: class {},
  TransactionMessage: class {
    compileToV0Message = vi.fn(() => ({}));
  },
  LAMPORTS_PER_SOL: 1e9,
}));

vi.mock("@solana/spl-token", () => ({
  getAssociatedTokenAddress: vi.fn(),
  createTransferInstruction: vi.fn(),
  createAssociatedTokenAccountInstruction: vi.fn(),
  getAccount: vi.fn(),
}));

vi.mock("bs58", () => ({
  default: { decode: vi.fn(() => new Uint8Array()), encode: vi.fn() },
}));

vi.mock("ethers", () => ({
  BrowserProvider: class {},
  ethers: {
    parseEther: vi.fn(),
    parseUnits: vi.fn(),
    Contract: class {},
    BrowserProvider: class {},
  },
  Eip1193Provider: class {},
}));

vi.mock("@/utils/sleep", () => ({
  sleep: vi.fn(() => Promise.resolve()),
}));
vi.mock("@/utils/toast", () => ({
  toastError: vi.fn(),
  toastInfo: vi.fn(),
  toastSuccess: vi.fn(),
}));

// ── Import after mocks ────────────────────────────────────────────────────────
import WalletConnectService from "../WalletConnectService";

// Mirror the value from @/shared to avoid importing the whole shared package.
const SOLANA_CHAIN_ID = 501;
const ETH_CHAIN_ID = 1;
const POLYGON_CHAIN_ID = 137;
const UNKNOWN_CHAIN_ID = 99999;
const SOLANA_CAIP_ID = "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Builds an inner provider mock (the UniversalProvider layer). */
function makeInnerProvider() {
  return { setDefaultChain: vi.fn() };
}

/** Builds a minimal AppKit SDK mock. */
function makeSdk(
  caipNetwork: { chainNamespace: string; id: number | string } | null,
  switchNetworkImpl?: () => Promise<void>,
  innerProvider?: ReturnType<typeof makeInnerProvider>
) {
  // A `request` function is required: getProviderForChain now validates the provider is a real
  // EIP-1193 provider (requireEip1193Provider) before using it.
  const outerProvider = innerProvider ? { provider: innerProvider, request: vi.fn() } : null;
  let current = caipNetwork;

  return {
    // getCaipNetwork() returns the (mutable) active network; a namespace arg still returns the
    // originally-provided value so EVM-restore lookups keep working.
    getCaipNetwork: vi.fn((namespace?: string) => (namespace ? caipNetwork : current)),
    // Default impl reflects the switch so switchToChainType's waitForActiveNamespace resolves.
    switchNetwork: vi.fn().mockImplementation(
      switchNetworkImpl ??
        ((network: any) => {
          current = network;

          return Promise.resolve();
        })
    ),
    getProvider: vi.fn().mockReturnValue(outerProvider),
  };
}

/** Creates a WalletConnectService instance, bypassing the singleton. */
function makeService(sdk: ReturnType<typeof makeSdk> | null) {
  // Constructor is public, so we can instantiate directly.
  const service = new WalletConnectService();
  (service as any).sdk = sdk;
  service.setTranslations((key: string) => key); // pass-through: messages === keys

  return service;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("WalletConnectService.ensureCorrectChain", () => {
  describe("Solana chain ID", () => {
    // A Solana swap MUST activate the Solana namespace first — otherwise, on a multichain
    // session whose active namespace drifted to eip155, the first swap fails and only works
    // after the user manually toggles chains (the reported "worst bug").
    it("activates the Solana namespace when the session drifted to EVM", async () => {
      const sdk = makeSdk({ chainNamespace: "eip155", id: ETH_CHAIN_ID });
      const service = makeService(sdk);

      await service.ensureCorrectChain(SOLANA_CHAIN_ID, false);

      expect(sdk.switchNetwork).toHaveBeenCalledTimes(1);
      expect(sdk.switchNetwork).toHaveBeenCalledWith(
        expect.objectContaining({ chainNamespace: "solana" })
      );
    });

    it("is a no-op when already on the Solana namespace", async () => {
      const sdk = makeSdk({ chainNamespace: "solana", id: SOLANA_CAIP_ID });
      const service = makeService(sdk);

      await service.ensureCorrectChain(SOLANA_CHAIN_ID, false);

      expect(sdk.switchNetwork).not.toHaveBeenCalled();
    });
  });

  describe("SDK not initialized", () => {
    it("throws even when skipAlert=true", async () => {
      const service = makeService(null);

      await expect(service.ensureCorrectChain(ETH_CHAIN_ID, true)).rejects.toThrow(
        "WalletConnect is not initialized"
      );
    });
  });

  describe("unknown chain ID (not in networkMap)", () => {
    it('throws with the "not supported" key', async () => {
      const sdk = makeSdk({ chainNamespace: "eip155", id: ETH_CHAIN_ID });
      const service = makeService(sdk);

      await expect(service.ensureCorrectChain(UNKNOWN_CHAIN_ID, true)).rejects.toThrow(
        "SwapConfirmation.chain.notSupported"
      );
    });
  });

  describe("already on the correct EVM chain (getCaipNetwork matches)", () => {
    // NOTE: calling switchNetwork when already on the right chain causes AppKit
    // to discard provider caches for ALL namespaces (eip155 AND solana), which
    // can leave the eip155 provider routing requests to Solana. So we return
    // early here and let sendToken's eth_requestAccounts fallback handle the
    // multichain routing issue at the point it actually manifests.

    it("returns early WITHOUT calling switchNetwork", async () => {
      const sdk = makeSdk({ chainNamespace: "eip155", id: ETH_CHAIN_ID });
      const service = makeService(sdk);

      await service.ensureCorrectChain(ETH_CHAIN_ID, false);

      expect(sdk.switchNetwork).not.toHaveBeenCalled();
    });

    it("does NOT emit status updates", async () => {
      const statusCallback = vi.fn();
      const sdk = makeSdk({ chainNamespace: "eip155", id: ETH_CHAIN_ID });
      const service = makeService(sdk);
      service.setStatusCallback(statusCallback);

      await service.ensureCorrectChain(ETH_CHAIN_ID, false);

      expect(statusCallback).not.toHaveBeenCalled();
    });

    it("works for non-mainnet EVM chains without calling switchNetwork", async () => {
      const sdk = makeSdk({ chainNamespace: "eip155", id: POLYGON_CHAIN_ID });
      const service = makeService(sdk);

      await service.ensureCorrectChain(POLYGON_CHAIN_ID, true);

      expect(sdk.switchNetwork).not.toHaveBeenCalled();
    });
  });

  describe("active chain is Solana namespace (multichain wallet defaulted to SOL)", () => {
    it("calls switchNetwork to move to the requested EVM chain", async () => {
      const sdk = makeSdk({ chainNamespace: "solana", id: SOLANA_CAIP_ID });
      const service = makeService(sdk);

      await service.ensureCorrectChain(ETH_CHAIN_ID, true);

      expect(sdk.switchNetwork).toHaveBeenCalledOnce();
    });

    it("emits switching/switched status messages when skipAlert=false", async () => {
      const statusCallback = vi.fn();
      const sdk = makeSdk({ chainNamespace: "solana", id: SOLANA_CAIP_ID });
      const service = makeService(sdk);
      service.setStatusCallback(statusCallback);

      await service.ensureCorrectChain(ETH_CHAIN_ID, false);

      expect(statusCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "requested",
          message: "SwapConfirmation.chain.switching",
        })
      );
      expect(statusCallback).toHaveBeenCalledWith(
        expect.objectContaining({ status: "requested", message: "SwapConfirmation.chain.switched" })
      );
    });

    it("does NOT emit status messages when skipAlert=true", async () => {
      const statusCallback = vi.fn();
      const sdk = makeSdk({ chainNamespace: "solana", id: SOLANA_CAIP_ID });
      const service = makeService(sdk);
      service.setStatusCallback(statusCallback);

      await service.ensureCorrectChain(ETH_CHAIN_ID, true);

      expect(statusCallback).not.toHaveBeenCalled();
    });

    it("throws with user-rejected message when switchNetwork rejects with code 4001", async () => {
      const sdk = makeSdk({ chainNamespace: "solana", id: SOLANA_CAIP_ID }, async () => {
        const e: any = new Error("User rejected");
        e.code = 4001;
        throw e;
      });
      const service = makeService(sdk);

      await expect(service.ensureCorrectChain(ETH_CHAIN_ID, true)).rejects.toThrow(
        "SwapConfirmation.chain.rejectedSwitchByUser"
      );
    });

    it("throws with cantSwitch message on any other switchNetwork error", async () => {
      const sdk = makeSdk({ chainNamespace: "solana", id: SOLANA_CAIP_ID }, async () => {
        throw new Error("Network error");
      });
      const service = makeService(sdk);

      await expect(service.ensureCorrectChain(ETH_CHAIN_ID, true)).rejects.toThrow(
        "SwapConfirmation.chain.cantSwitch"
      );
    });
  });

  describe("active chain is a different EVM chain", () => {
    it("calls switchNetwork to change to the target chain", async () => {
      // Currently on Polygon (137), want Ethereum (1)
      const sdk = makeSdk({ chainNamespace: "eip155", id: POLYGON_CHAIN_ID });
      const service = makeService(sdk);

      await service.ensureCorrectChain(ETH_CHAIN_ID, true);

      expect(sdk.switchNetwork).toHaveBeenCalledOnce();
    });

    it("emits switching/switched status messages when skipAlert=false", async () => {
      const statusCallback = vi.fn();
      const sdk = makeSdk({ chainNamespace: "eip155", id: POLYGON_CHAIN_ID });
      const service = makeService(sdk);
      service.setStatusCallback(statusCallback);

      await service.ensureCorrectChain(ETH_CHAIN_ID, false);

      expect(statusCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "requested",
          message: "SwapConfirmation.chain.switching",
        })
      );
      expect(statusCallback).toHaveBeenCalledWith(
        expect.objectContaining({ status: "requested", message: "SwapConfirmation.chain.switched" })
      );
    });
  });
});

describe("WalletConnectService.getProviderForChain", () => {
  it("throws when SDK is not initialized", () => {
    const service = makeService(null);
    expect(() => (service as any).getProviderForChain(ETH_CHAIN_ID)).toThrow(
      "WalletConnect is not initialized"
    );
  });

  it("calls setDefaultChain on the inner provider with eip155:<chainId>", () => {
    const inner = makeInnerProvider();
    const sdk = makeSdk({ chainNamespace: "eip155", id: ETH_CHAIN_ID }, undefined, inner);
    const service = makeService(sdk);

    (service as any).getProviderForChain(ETH_CHAIN_ID);

    expect(inner.setDefaultChain).toHaveBeenCalledWith(`eip155:${ETH_CHAIN_ID}`);
  });

  it("calls setDefaultChain with the correct chainId for non-mainnet chains", () => {
    const inner = makeInnerProvider();
    const sdk = makeSdk({ chainNamespace: "eip155", id: POLYGON_CHAIN_ID }, undefined, inner);
    const service = makeService(sdk);

    (service as any).getProviderForChain(POLYGON_CHAIN_ID);

    expect(inner.setDefaultChain).toHaveBeenCalledWith(`eip155:${POLYGON_CHAIN_ID}`);
  });

  it("does not throw when setDefaultChain throws (graceful fallback)", () => {
    const inner = {
      setDefaultChain: vi.fn().mockImplementation(() => {
        throw new Error("provider error");
      }),
    };
    const sdk = makeSdk({ chainNamespace: "eip155", id: ETH_CHAIN_ID }, undefined, inner);
    const service = makeService(sdk);

    expect(() => (service as any).getProviderForChain(ETH_CHAIN_ID)).not.toThrow();
  });

  it("calls setDefaultChain on the outer provider when no inner .provider exists", () => {
    const outer = { setDefaultChain: vi.fn(), request: vi.fn() };
    const sdk = {
      getCaipNetwork: vi.fn().mockReturnValue({ chainNamespace: "eip155", id: ETH_CHAIN_ID }),
      switchNetwork: vi.fn().mockResolvedValue(undefined),
      getProvider: vi.fn().mockReturnValue(outer),
    };
    const service = makeService(sdk);

    (service as any).getProviderForChain(ETH_CHAIN_ID);

    expect(outer.setDefaultChain).toHaveBeenCalledWith(`eip155:${ETH_CHAIN_ID}`);
  });
});
