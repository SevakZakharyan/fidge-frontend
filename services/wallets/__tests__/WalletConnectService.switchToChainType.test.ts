import { describe, it, expect, vi } from "vitest";

// ── Mock heavy external dependencies so the module loads in a plain Node env ──

vi.mock("@reown/appkit/react", () => ({}));

// NOTE: vi.mock factories are hoisted above const declarations, so the network objects are
// inlined here. The assertion constants below hold the same values (matched by deep equality).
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

// Assertion constants — same values as the mocked module (compared by deep equality).
const MAINNET = { id: 1, chainNamespace: "eip155", name: "Ethereum" };
const SOLANA = { id: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp", chainNamespace: "solana", name: "Solana" };

vi.mock("@solana/web3.js", () => ({
  Connection: class {},
  PublicKey: class {
    constructor(_k: string) {}
  },
  Transaction: class {},
  VersionedTransaction: { deserialize: vi.fn() },
  SystemProgram: { transfer: vi.fn() },
  TransactionInstruction: class {},
  TransactionMessage: class {},
  LAMPORTS_PER_SOL: 1e9,
}));

vi.mock("@solana/spl-token", () => ({
  getAssociatedTokenAddress: vi.fn(),
  createTransferInstruction: vi.fn(),
  createAssociatedTokenAccountInstruction: vi.fn(),
  getAccount: vi.fn(),
}));

vi.mock("bs58", () => ({ default: { decode: vi.fn(), encode: vi.fn() } }));

vi.mock("ethers", () => ({
  BrowserProvider: class {},
  ethers: { BrowserProvider: class {} },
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

type CaipNetwork = { chainNamespace: string; id: number | string };

/**
 * Minimal AppKit SDK mock. `getCaipNetwork()` (no arg) returns the ACTIVE network; passing a
 * namespace returns that namespace's last-active network (used for restoring the EVM chain).
 */
function makeSdk(active: CaipNetwork | null, eip155Network?: CaipNetwork | null) {
  let current = active;

  return {
    getCaipNetwork: vi.fn((namespace?: string) =>
      namespace === "eip155" ? (eip155Network ?? undefined) : current
    ),
    // Reflect the switch so waitForActiveNamespace resolves immediately (mirrors the real flip).
    switchNetwork: vi.fn((network: CaipNetwork) => {
      current = network;

      return Promise.resolve();
    }),
  };
}

function makeService(sdk: ReturnType<typeof makeSdk> | null) {
  const service = new WalletConnectService();
  (service as any).sdk = sdk;
  service.setTranslations((key: string) => key);

  return service;
}

describe("WalletConnectService.switchToChainType", () => {
  it("throws when the SDK is not initialized", async () => {
    const service = makeService(null);

    await expect(service.switchToChainType("solana")).rejects.toThrow(
      "WalletConnect is not initialized"
    );
  });

  describe("to Solana", () => {
    it("switches to the Solana network when currently on EVM", async () => {
      const sdk = makeSdk({ chainNamespace: "eip155", id: 1 });
      const service = makeService(sdk);

      await service.switchToChainType("solana");

      expect(sdk.switchNetwork).toHaveBeenCalledTimes(1);
      expect(sdk.switchNetwork).toHaveBeenCalledWith(SOLANA);
    });

    it("is a no-op when already on the Solana namespace", async () => {
      const sdk = makeSdk({ chainNamespace: "solana", id: SOLANA.id });
      const service = makeService(sdk);

      await service.switchToChainType("solana");

      expect(sdk.switchNetwork).not.toHaveBeenCalled();
    });
  });

  describe("to EVM", () => {
    it("restores the last-active EVM network when currently on Solana", async () => {
      const sdk = makeSdk(
        { chainNamespace: "solana", id: SOLANA.id },
        { chainNamespace: "eip155", id: 42161 }
      );
      const service = makeService(sdk);

      await service.switchToChainType("evm");

      expect(sdk.getCaipNetwork).toHaveBeenCalledWith("eip155");
      expect(sdk.switchNetwork).toHaveBeenCalledWith({ chainNamespace: "eip155", id: 42161 });
    });

    it("falls back to mainnet when no last-active EVM network exists", async () => {
      const sdk = makeSdk({ chainNamespace: "solana", id: SOLANA.id }, null);
      const service = makeService(sdk);

      await service.switchToChainType("evm");

      expect(sdk.switchNetwork).toHaveBeenCalledWith(MAINNET);
    });

    it("is a no-op when already on the EVM namespace", async () => {
      const sdk = makeSdk({ chainNamespace: "eip155", id: 1 });
      const service = makeService(sdk);

      await service.switchToChainType("evm");

      expect(sdk.switchNetwork).not.toHaveBeenCalled();
    });
  });
});
