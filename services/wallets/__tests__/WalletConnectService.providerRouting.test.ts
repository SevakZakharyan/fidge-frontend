import { describe, it, expect, vi } from "vitest";

/**
 * Regression tests for the prod bug: connect a Solana wallet (Phantom) → Disconnect → connect an EVM
 * wallet → Send on Ethereum FAILS with "JSON-RPC provider for solana:5eykt4… not found" in response
 * to an `eth_accounts` request.
 *
 * Root cause: on a multichain WalletConnect session, `sdk.getProvider('eip155')` returns the SHARED
 * UniversalProvider. A chain-less request — which is exactly what ethers' BrowserProvider.getSigner()
 * issues for `eth_accounts` — routes to the FIRST namespace in the session (Object.keys(namespaces)[0]),
 * NOT to eip155. Having connected Solana first, that namespace is `solana`, so the EVM `eth_accounts`
 * is dispatched to the (now torn-down) Solana provider and throws. `setDefaultChain('eip155:1')` does
 * NOT fix this — it only changes the default chain WITHIN eip155, not which namespace an unqualified
 * request routes to.
 *
 * The fix pins every request from the EVM provider to `eip155:<chainId>`, forcing correct routing.
 */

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
import WalletConnectService, { pinEip1193RequestsToChain } from "../WalletConnectService";

const SOLANA_CAIP = "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";
const ETH_CHAIN_ID = 1;
const POLYGON_CHAIN_ID = 137;

/**
 * A faithful miniature of `@walletconnect/universal-provider` that reproduces the ONE behaviour that
 * causes the bug: a chain-less `request` routes to the first configured namespace, while a request
 * carrying an explicit `chain` routes there instead. `namespaceOrder` controls which namespace is
 * "first" — set it to `['solana', 'eip155']` to model "connected Phantom first, then an EVM wallet".
 */
function makeUniversalProvider(namespaceOrder: string[]) {
  // Per-namespace request sinks. The solana sink throws exactly like the real provider does once
  // its rpc provider has been torn down after disconnect.
  const eip155Sink = vi.fn(async () => ["0xd943Ef3495ad856282B8c5D29a96585C5aCc4Ca7"]);
  const solanaSink = vi.fn(async () => {
    throw new Error(`JSON-RPC provider for ${SOLANA_CAIP} not found`);
  });

  const provider = {
    setDefaultChain: vi.fn(),
    // request(args, chain?, expiry?) — mirrors UniversalProvider.request + validateChain.
    request: vi.fn(async (_args: unknown, chain?: string) => {
      const namespace = chain ? chain.split(":")[0] : namespaceOrder[0];

      if (namespace === "eip155") {
        return eip155Sink();
      }

      return solanaSink();
    }),
    // Present so a ProviderUtil-style consumer could read it; unused here.
    session: { namespaces: {} as Record<string, unknown> },
  };

  return { provider, eip155Sink, solanaSink };
}

function makeService(getProviderImpl: () => unknown) {
  const service = new WalletConnectService();
  (service as any).sdk = {
    getCaipNetwork: vi.fn(() => ({ chainNamespace: "eip155", id: ETH_CHAIN_ID })),
    switchNetwork: vi.fn().mockResolvedValue(undefined),
    getProvider: vi.fn(getProviderImpl),
  };
  service.setTranslations((key: string) => key);

  return service;
}

describe("pinEip1193RequestsToChain", () => {
  it("pins a chain-less eth_accounts to eip155 for a UniversalProvider (the bug fix)", async () => {
    // Solana connected first → without a pin, a chain-less request routes to Solana and throws.
    const { provider, eip155Sink, solanaSink } = makeUniversalProvider(["solana", "eip155"]);

    const pinned = pinEip1193RequestsToChain(provider, "eip155:1");
    const accounts = await pinned.request({ method: "eth_accounts", params: [] });

    expect(accounts).toEqual(["0xd943Ef3495ad856282B8c5D29a96585C5aCc4Ca7"]);
    expect(eip155Sink).toHaveBeenCalledTimes(1);
    expect(solanaSink).not.toHaveBeenCalled();
    // The underlying provider was called WITH the explicit eip155 chain.
    expect(provider.request).toHaveBeenCalledWith(
      { method: "eth_accounts", params: [] },
      "eip155:1"
    );
  });

  it("demonstrates the failure WITHOUT the pin: chain-less request routes to Solana and throws", async () => {
    const { provider } = makeUniversalProvider(["solana", "eip155"]);

    await expect(provider.request({ method: "eth_accounts", params: [] })).rejects.toThrow(
      `JSON-RPC provider for ${SOLANA_CAIP} not found`
    );
  });

  it("leaves a plain injected provider (no setDefaultChain) untouched", () => {
    const injected = { request: vi.fn() };

    expect(pinEip1193RequestsToChain(injected, "eip155:1")).toBe(injected);
  });
});

describe("WalletConnectService.getProviderForChain — missing EVM connection", () => {
  // Regression: a session with NO live EVM connection (Solana-only wallet — Solflare, or
  // Phantom whose eip155 namespace was never approved) made sdk.getProvider('eip155') return
  // undefined, which flowed into `new BrowserProvider(null)` and died at swap time as ethers'
  // opaque "invalid EIP-1193 provider (argument=ethereum, value=null, INVALID_ARGUMENT)".
  it("throws an actionable error (not ethers INVALID_ARGUMENT) when no eip155 provider exists", () => {
    const service = makeService(() => undefined);

    expect(() => (service as any).getProviderForChain(ETH_CHAIN_ID)).toThrow(
      /No EVM wallet connection is active/
    );
    expect(() => (service as any).getProviderForChain(ETH_CHAIN_ID)).not.toThrow(
      /INVALID_ARGUMENT|invalid EIP-1193/
    );
  });

  it("requireEip1193Provider passes a valid provider through untouched", () => {
    const service = makeService(() => undefined);
    const valid = { request: vi.fn() };

    expect((service as any).requireEip1193Provider(valid)).toBe(valid);
  });

  it("requireEip1193Provider rejects null, undefined, and request-less objects", () => {
    const service = makeService(() => undefined);

    for (const bad of [null, undefined, {}, { request: "not-a-fn" }]) {
      expect(() => (service as any).requireEip1193Provider(bad)).toThrow(
        /No EVM wallet connection is active/
      );
    }
  });
});

describe("WalletConnectService.getProviderForChain — multichain routing", () => {
  it("returns a provider that routes eth_accounts to eip155 after a Solana-first session", async () => {
    const { provider, eip155Sink, solanaSink } = makeUniversalProvider(["solana", "eip155"]);
    const service = makeService(() => provider);

    const pinned = (service as any).getProviderForChain(ETH_CHAIN_ID) as {
      request: (args: unknown) => Promise<unknown>;
    };
    const accounts = await pinned.request({ method: "eth_accounts", params: [] });

    expect(accounts).toEqual(["0xd943Ef3495ad856282B8c5D29a96585C5aCc4Ca7"]);
    expect(eip155Sink).toHaveBeenCalledTimes(1);
    expect(solanaSink).not.toHaveBeenCalled();
    // setDefaultChain is still driven for AppKit's own bookkeeping.
    expect(provider.setDefaultChain).toHaveBeenCalledWith(`eip155:${ETH_CHAIN_ID}`);
  });

  it("pins to the requested (non-mainnet) EVM chain", async () => {
    const { provider } = makeUniversalProvider(["solana", "eip155"]);
    const service = makeService(() => provider);

    const pinned = (service as any).getProviderForChain(POLYGON_CHAIN_ID) as {
      request: (args: unknown) => Promise<unknown>;
    };
    await pinned.request({ method: "eth_accounts", params: [] });

    expect(provider.request).toHaveBeenCalledWith(
      { method: "eth_accounts", params: [] },
      `eip155:${POLYGON_CHAIN_ID}`
    );
  });
});
