import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Identifier surfacing for the swap-status tracker.
 *
 * `executeSwap` must return `{ swapIntentId, externalId, orderHash? }` on success so
 * `ReviewSwapDetails` can hand the swap to the persistent status pill. This asserts the surfaced
 * shape for EACH execution path:
 *   - classic same-chain (EVM)        → externalId = tx hash, no orderHash
 *   - native cross-chain (onchain-tx) → externalId = order hash, orderHash set
 *   - Solana same-chain               → externalId = Solana tx signature, no orderHash
 *   - Solana cross-chain              → externalId = order hash, orderHash set
 *   - success WITHOUT a swapIntentId  → still success, but no ids surfaced (nothing to track)
 *
 * (The wrapped/intent cross-chain path's surfaced ids are asserted in
 * `BaseWalletService.nativeCrossChain.test.ts`.)
 */

vi.mock("@solana/web3.js", () => {
  class VersionedTransaction {
    // Force the legacy (Transaction.from) branch so the signSolanaTransaction hook is exercised.
    static deserialize = vi.fn(() => {
      throw new Error("not a versioned tx");
    });
  }
  class Transaction {
    static from = vi.fn(() => ({ serialize: () => new Uint8Array([1, 2, 3]) }));
  }
  class Connection {
    constructor(_url: string, _commitment: string) {}
    sendRawTransaction = vi.fn(async () => "solana-sig-1");
    getLatestBlockhash = vi.fn(async () => ({ blockhash: "bh", lastValidBlockHeight: 1 }));
    confirmTransaction = vi.fn(async () => ({ value: { err: null } }));
  }

  return {
    Connection,
    PublicKey: class {
      constructor(_k: string) {}
    },
    Transaction,
    VersionedTransaction,
    SystemProgram: { transfer: vi.fn() },
    TransactionInstruction: class {},
    TransactionMessage: class {},
    LAMPORTS_PER_SOL: 1e9,
  };
});

vi.mock("@solana/spl-token", () => ({
  getAssociatedTokenAddress: vi.fn(),
  createTransferInstruction: vi.fn(),
  createAssociatedTokenAccountInstruction: vi.fn(),
  getAccount: vi.fn(),
}));

vi.mock("bs58", () => ({ default: { decode: vi.fn(), encode: vi.fn() } }));

vi.mock("ethers", () => ({
  BrowserProvider: class {
    constructor(_p: unknown) {}
  },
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

import { type SwapParams } from "@/types/swap";
import BaseWalletService from "../BaseWalletService";

const WALLET = "0xd943Ef3495ad856282B8c5D29a96585C5aCc4Ca7";
const SOLANA_CHAIN_ID = 501;

class TestWalletService extends BaseWalletService {
  public sentTransactions: any[] = [];

  constructor() {
    super();
    this.setTranslations((key: string) => key);
    this.setStatusCallback(() => {});
  }

  public async connect(): Promise<boolean> {
    return true;
  }

  public async ensureCorrectChain(): Promise<void> {}

  protected getProvider(): any {
    return { request: vi.fn() };
  }

  protected async sendTransaction(_provider: any, transaction: any): Promise<string> {
    this.sentTransactions.push(transaction);

    return `0xhash-${this.sentTransactions.length}`;
  }

  protected async signTypedData(): Promise<string> {
    return "0xsig-1";
  }

  // Solana legacy-tx signing hook — return a serializable stand-in for the signed transaction.
  protected async signSolanaTransaction(): Promise<any> {
    return { serialize: () => new Uint8Array([9, 9, 9]) };
  }

  protected async signSolanaVersionedTransaction(): Promise<never> {
    throw new Error("not used");
  }

  protected override async waitForTransaction(): Promise<boolean> {
    return true;
  }
}

type FetchCall = { url: string; body: any };

function mockApi(swapCallData: any) {
  const calls: FetchCall[] = [];

  const fetchMock = vi.fn(async (url: string, init?: any) => {
    const body = init?.body ? JSON.parse(init.body) : undefined;
    calls.push({ url, body });

    if (url.includes("/trusted/spender")) {
      return { ok: true, status: 200, json: async () => ({ address: "0xspender" }) };
    }
    if (url.includes("/transaction/swap-calldata")) {
      return { ok: true, status: 200, json: async () => swapCallData };
    }
    if (url.includes("/transaction/submit-cross-chain-order")) {
      return { ok: true, status: 201, json: async () => ({}) };
    }
    if (url.includes("/transaction/record-swap")) {
      return { ok: true, status: 201, json: async () => ({}) };
    }

    throw new Error(`Unexpected fetch: ${url}`);
  });

  vi.stubGlobal("fetch", fetchMock);

  return { calls, callsTo: (fragment: string) => calls.filter((c) => c.url.includes(fragment)) };
}

const evmParams = (overrides: Partial<SwapParams> = {}): SwapParams => ({
  swapFromContractAddress: "native",
  swapToContractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  swapFromAmount: "1",
  swapToAmount: "3000",
  fromChainId: 1,
  toChainId: 1,
  maxSlippage: 1,
  autoMaxSlippage: false,
  walletAddress: WALLET,
  transactionDeadline: 20,
  ...overrides,
});

const solanaParams = (overrides: Partial<SwapParams> = {}): SwapParams =>
  evmParams({
    swapFromContractAddress: "So11111111111111111111111111111111111111112",
    fromChainId: SOLANA_CHAIN_ID,
    toChainId: SOLANA_CHAIN_ID,
    walletAddress: "SoLWa11etAddr1111111111111111111111111111111",
    ...overrides,
  });

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("executeSwap — identifier surfacing per path", () => {
  it("classic same-chain: surfaces swapIntentId + externalId=txHash, no orderHash", async () => {
    mockApi({
      tx: { to: "0xr", data: "0xd", value: "0", gas: 21000, gasPrice: "1000000000" },
      swapIntentId: "intent-classic",
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(evmParams());

    expect(result.success).toBe(true);
    expect(result.swapIntentId).toBe("intent-classic");
    expect(result.externalId).toBe("0xhash-1");
    expect(result.orderHash).toBeUndefined();
  });

  it("native cross-chain (onchain-tx): surfaces swapIntentId + externalId=orderHash + orderHash", async () => {
    mockApi({
      executionMode: "onchain-tx",
      tx: {
        to: "0x1111111254eeb25477b68fb85ed929f73a960582",
        data: "0xdeadbeef",
        value: "1000000000000000000",
        chainId: 56,
      },
      quoteId: "quote-1",
      orderHash: "0xorderhash-native",
      sh: ["0xsecret"],
      swapIntentId: "intent-native",
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(evmParams({ fromChainId: 56, toChainId: 137 }));

    expect(result.success).toBe(true);
    expect(result.swapIntentId).toBe("intent-native");
    expect(result.externalId).toBe("0xorderhash-native");
    expect(result.orderHash).toBe("0xorderhash-native");
  });

  it("Solana same-chain: surfaces swapIntentId + externalId=solana signature, no orderHash", async () => {
    const api = mockApi({ swapTransaction: "AQID", swapIntentId: "intent-sol-same" });
    const service = new TestWalletService();

    const result = await service.executeSwap(solanaParams());

    expect(result.success).toBe(true);
    expect(result.swapIntentId).toBe("intent-sol-same");
    expect(result.externalId).toBe("solana-sig-1");
    expect(result.orderHash).toBeUndefined();
    // Recorded against the Solana signature (no EVM tx broadcast on this path).
    expect(service.sentTransactions).toHaveLength(0);
    expect(api.callsTo("/transaction/record-swap")[0].body.externalId).toBe("solana-sig-1");
  });

  it("Solana cross-chain: surfaces swapIntentId + externalId=orderHash + orderHash", async () => {
    mockApi({
      swapTransaction: "AQID",
      order: { maker: "sol-maker" },
      quoteId: "quote-sol-x",
      sh: ["0xsecret"],
      orderHash: "0xorderhash-sol",
      swapIntentId: "intent-sol-cross",
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(solanaParams({ toChainId: 1 }));

    expect(result.success).toBe(true);
    expect(result.swapIntentId).toBe("intent-sol-cross");
    expect(result.externalId).toBe("0xorderhash-sol");
    expect(result.orderHash).toBe("0xorderhash-sol");
  });

  it("success WITHOUT a swapIntentId surfaces success:true but no ids (nothing to track)", async () => {
    // recordSwap early-returns when the gateway issued no intent id, so lastRecordedSwap stays null
    // and executeSwap has nothing to surface — the UI guard then skips addTrackedSwap.
    mockApi({ tx: { to: "0xr", data: "0xd", value: "0", gas: 21000, gasPrice: "1000000000" } });
    const service = new TestWalletService();

    const result = await service.executeSwap(evmParams());

    expect(result).toEqual({ success: true });
    expect(result.swapIntentId).toBeUndefined();
    expect(result.externalId).toBeUndefined();
  });
});
