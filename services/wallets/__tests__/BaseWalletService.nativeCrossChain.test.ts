import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Native EVM cross-chain sell — `executionMode: 'onchain-tx'`.
 *
 * The maker broadcasts ONE on-chain tx (wrap native→wrapped + deploy escrow + open order), then a
 * MINIMAL settlement POST — no order/signature. This asserts:
 *  - onchain-tx: sendTransaction gets the right { to, data, value }, the minimal submit body is
 *    posted, and nothing is signed (signTypedData never called);
 *  - the wrapped/intent path (typedData) is unchanged: it signs and posts the full order body;
 *  - `nativeCrossChainUnsupported` returns the fallback flag without touching the wallet;
 *  - an unknown executionMode fails clearly;
 *  - executionMode only ever engages CROSS-CHAIN — a same-chain native swap is byte-for-byte the
 *    classic path and never reads it.
 */

vi.mock("@solana/web3.js", () => ({
  Connection: class {},
  PublicKey: class {
    constructor(_k: string) {}
  },
  Transaction: class {},
  VersionedTransaction: class {
    static deserialize = vi.fn();
  },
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

import { SwapStatus, type SwapParams } from "@/types/swap";
import BaseWalletService from "../BaseWalletService";

const WALLET = "0xd943Ef3495ad856282B8c5D29a96585C5aCc4Ca7";
const SOLANA_CHAIN_ID = 501;

/** onchain-tx calldata: native amount in wei (decimal) — the service hex-formats it for eth_sendTransaction. */
const ONCHAIN_TX = {
  to: "0x1111111254eeb25477b68fb85ed929f73a960582",
  data: "0xdeadbeef",
  value: "1000000000000000000", // 1e18 wei → 0xde0b6b3a7640000
  chainId: 56,
};

class TestWalletService extends BaseWalletService {
  public sentTransactions: any[] = [];
  public signedPayloads: string[] = [];
  public statuses: { status: SwapStatus; message?: string }[] = [];

  constructor() {
    super();
    this.setTranslations((key: string) => key);
    this.setStatusCallback((update) => {
      this.statuses.push({ status: update.status, message: update.message });
    });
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

  protected async signTypedData(
    _provider: any,
    _walletAddress: string,
    data: any
  ): Promise<string> {
    this.signedPayloads.push(data);

    return "0xsig-1";
  }

  protected async signSolanaTransaction(): Promise<any> {
    throw new Error("not used");
  }

  protected async signSolanaVersionedTransaction(): Promise<never> {
    throw new Error("not used");
  }

  // Generic receipt wait (used for both approvals and the native onchain tx) — resolve immediately.
  protected override async waitForTransaction(): Promise<boolean> {
    return true;
  }
}

const CROSS_CHAIN_NATIVE: SwapParams = {
  swapFromContractAddress: "native",
  swapToContractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  swapFromAmount: "1",
  swapToAmount: "3000",
  fromChainId: 56, // BSC
  toChainId: 137, // Polygon
  maxSlippage: 1,
  autoMaxSlippage: false,
  walletAddress: WALLET,
  transactionDeadline: 20,
};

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

  return {
    calls,
    callsTo: (fragment: string) => calls.filter((c) => c.url.includes(fragment)),
  };
}

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("executeSwap — native cross-chain (executionMode: onchain-tx)", () => {
  it("broadcasts the maker tx with the right { to, data, value } and does NOT sign anything", async () => {
    mockApi({
      executionMode: "onchain-tx",
      tx: { ...ONCHAIN_TX },
      quoteId: "quote-1",
      orderHash: "0xorderhash-1",
      sh: ["0xsecret"],
      swapIntentId: "intent-native-1",
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(CROSS_CHAIN_NATIVE);

    expect(result).toMatchObject({ success: true });

    // Nothing was signed — the gateway derives the ERC-1271 signature server-side.
    expect(service.signedPayloads).toHaveLength(0);

    // Exactly one tx, carrying the maker calldata; value hex-formatted from wei.
    expect(service.sentTransactions).toHaveLength(1);
    const tx = service.sentTransactions[0];
    expect(tx.to).toBe(ONCHAIN_TX.to);
    expect(tx.data).toBe(ONCHAIN_TX.data);
    expect(tx.value).toBe("0xde0b6b3a7640000"); // 1e18 wei
    expect(tx.from).toBe(WALLET);

    expect(service.statuses.at(-1)?.status).toBe(SwapStatus.SUCCESS);
  });

  it("submits the MINIMAL settlement body { quoteId, srcChainId, executionMode } — no order/signature", async () => {
    const api = mockApi({
      executionMode: "onchain-tx",
      tx: { ...ONCHAIN_TX },
      quoteId: "quote-1",
      orderHash: "0xorderhash-1",
      sh: ["0xsecret"],
      swapIntentId: "intent-native-1",
    });
    const service = new TestWalletService();

    await service.executeSwap(CROSS_CHAIN_NATIVE);

    const submits = api.callsTo("/transaction/submit-cross-chain-order");
    expect(submits).toHaveLength(1);
    expect(submits[0].body).toEqual({
      quoteId: "quote-1",
      srcChainId: 56,
      executionMode: "onchain-tx",
    });
    // No order / signature leaked into the minimal body.
    expect(submits[0].body.order).toBeUndefined();
    expect(submits[0].body.signature).toBeUndefined();
  });

  it("sends walletAddress (maker) on the swap-calldata request", async () => {
    const api = mockApi({
      executionMode: "onchain-tx",
      tx: { ...ONCHAIN_TX },
      quoteId: "quote-1",
      orderHash: "0xorderhash-1",
      sh: ["0xsecret"],
    });
    const service = new TestWalletService();

    await service.executeSwap(CROSS_CHAIN_NATIVE);

    const calldataCall = api.callsTo("/transaction/swap-calldata")[0];
    expect(calldataCall.body.walletAddress).toBe(WALLET);
  });

  it("records the swap against the order hash after the tx confirms", async () => {
    const api = mockApi({
      executionMode: "onchain-tx",
      tx: { ...ONCHAIN_TX },
      quoteId: "quote-1",
      orderHash: "0xorderhash-1",
      sh: ["0xsecret"],
      swapIntentId: "intent-native-1",
    });
    const service = new TestWalletService();

    await service.executeSwap(CROSS_CHAIN_NATIVE);

    const records = api.callsTo("/transaction/record-swap");
    expect(records).toHaveLength(1);
    expect(records[0].body.swapIntentId).toBe("intent-native-1");
    expect(records[0].body.externalId).toBe("0xorderhash-1");
  });
});

describe("executeSwap — wrapped/intent cross-chain (executionMode: intent-signature) unchanged", () => {
  const TYPED_DATA = {
    domain: {
      name: "FusionOrder",
      chainId: 56,
      verifyingContract: "0x00000000000000000000000000000000000000aa",
    },
    types: { Order: [{ name: "maker", type: "address" }] },
    primaryType: "Order",
    message: { maker: WALLET, makingAmount: "1000" },
  };

  function intentQuote(executionMode?: string) {
    return {
      ...(executionMode ? { executionMode } : {}),
      typedData: TYPED_DATA,
      extension: "0xext",
      quoteId: "quote-intent",
      sh: ["0xsecret"],
      orderHash: "0xorderhash-intent",
      swapIntentId: "intent-wrapped-1",
    };
  }

  it("signs the typed-data order and posts the FULL order body (no on-chain tx)", async () => {
    const api = mockApi(intentQuote("intent-signature"));
    const service = new TestWalletService();

    const result = await service.executeSwap(CROSS_CHAIN_NATIVE);

    expect(result).toMatchObject({ success: true });
    // Cross-chain surfaces the order hash under both externalId and orderHash for the status tracker.
    expect(result.swapIntentId).toBe("intent-wrapped-1");
    expect(result.externalId).toBe("0xorderhash-intent");
    expect(result.orderHash).toBe("0xorderhash-intent");

    // Signed the EIP-712 order; never broadcast a tx.
    expect(service.signedPayloads).toHaveLength(1);
    expect(service.signedPayloads[0]).toBe(JSON.stringify(TYPED_DATA));
    expect(service.sentTransactions).toHaveLength(0);

    const submits = api.callsTo("/transaction/submit-cross-chain-order");
    expect(submits).toHaveLength(1);
    expect(submits[0].body.order).toEqual(TYPED_DATA.message);
    expect(submits[0].body.signature).toBe("0xsig-1");
    expect(submits[0].body.quoteId).toBe("quote-intent");
    expect(submits[0].body.srcChainId).toBe(56);
    // The full order body must NOT carry the native discriminator.
    expect(submits[0].body.executionMode).toBeUndefined();
  });

  it("treats an ABSENT executionMode exactly like intent-signature (older gateway)", async () => {
    const api = mockApi(intentQuote(undefined));
    const service = new TestWalletService();

    const result = await service.executeSwap(CROSS_CHAIN_NATIVE);

    expect(result).toMatchObject({ success: true });
    expect(service.signedPayloads).toHaveLength(1);
    expect(service.sentTransactions).toHaveLength(0);
    expect(api.callsTo("/transaction/submit-cross-chain-order")).toHaveLength(1);
  });
});

describe("executeSwap — nativeCrossChainUnsupported fallback", () => {
  it("returns the fallback flag without signing or broadcasting anything", async () => {
    mockApi({ nativeCrossChainUnsupported: true, chainId: 56 });
    const service = new TestWalletService();

    const result = await service.executeSwap(CROSS_CHAIN_NATIVE);

    expect(result).toEqual({ success: false, nativeCrossChainUnsupported: true, chainId: 56 });
    expect(service.signedPayloads).toHaveLength(0);
    expect(service.sentTransactions).toHaveLength(0);
    expect(service.statuses.at(-1)?.status).toBe(SwapStatus.ERROR);
  });
});

describe("executeSwap — unknown executionMode fails clearly", () => {
  it("does not sign or broadcast, and reports an error result", async () => {
    mockApi({ executionMode: "teleport", quoteId: "q", swapIntentId: "intent-x" });
    const service = new TestWalletService();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await service.executeSwap(CROSS_CHAIN_NATIVE);

    expect(result).toEqual({ success: false, uncaughtError: true });
    expect(service.signedPayloads).toHaveLength(0);
    expect(service.sentTransactions).toHaveLength(0);

    const logged = consoleError.mock.calls.flat().find((a) => a instanceof Error) as Error;
    expect(logged.message).toContain("unsupported executionMode");
  });
});

describe("executeSwap — GUARDRAIL: same-chain native is the classic path, executionMode ignored", () => {
  it("runs the classic tx for a same-chain native swap even when executionMode is present", async () => {
    // Same-chain (BSC → BSC). A stray executionMode on the response must be IGNORED — same-chain
    // swaps never enter the cross-chain branch.
    const api = mockApi({
      executionMode: "onchain-tx",
      tx: { to: "0xrouter", data: "0xclassic", value: "0", gas: 250000, gasPrice: "1500000000" },
      swapIntentId: "intent-samechain",
    });
    const service = new TestWalletService();

    const result = await service.executeSwap({
      ...CROSS_CHAIN_NATIVE,
      fromChainId: 56,
      toChainId: 56,
    });

    expect(result).toMatchObject({ success: true });
    // Classic path: one tx broadcast, nothing signed, and NO cross-chain settlement POST.
    expect(service.sentTransactions).toHaveLength(1);
    expect(service.sentTransactions[0].data).toBe("0xclassic");
    expect(service.signedPayloads).toHaveLength(0);
    expect(api.callsTo("/transaction/submit-cross-chain-order")).toHaveLength(0);
    // Recorded against the classic tx hash, not an order hash.
    expect(api.callsTo("/transaction/record-swap")[0].body.externalId).toBe("0xhash-1");
  });
});

describe("executeSwap — GUARDRAIL: native + Solana source is never native-executed", () => {
  it("does not take the onchain-tx path for a Solana source (routes to the SVM branch)", async () => {
    // Sol → EVM with an onchain-tx-shaped response. `!fromIsSolana` gates the EVM branch out, so
    // the native onchain handler is never reached; the Solana branch has no usable tx and errors.
    const api = mockApi({
      executionMode: "onchain-tx",
      tx: { ...ONCHAIN_TX },
      quoteId: "quote-sol",
      orderHash: "0xorderhash-sol",
      sh: ["0xsecret"],
    });
    const service = new TestWalletService();
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await service.executeSwap({
      ...CROSS_CHAIN_NATIVE,
      fromChainId: SOLANA_CHAIN_ID,
      toChainId: 1,
    });

    // Not native-executed: no EVM tx broadcast, and no minimal onchain-tx settlement POST.
    expect(result.success).toBe(false);
    expect(service.sentTransactions).toHaveLength(0);
    const onchainSubmits = api
      .callsTo("/transaction/submit-cross-chain-order")
      .filter((c) => c.body?.executionMode === "onchain-tx");
    expect(onchainSubmits).toHaveLength(0);
  });
});
