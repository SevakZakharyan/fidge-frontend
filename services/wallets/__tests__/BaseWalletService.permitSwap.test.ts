import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Permit2 handshake: `swap-calldata` can answer with a permit challenge instead of calldata.
 * The signature is OFF-CHAIN (no gas, never a transaction) and is traded for the normalized `{ tx }`
 * every other gateway already returns.
 *
 * Guards three things at once:
 *  - the permit path signs and makes the second call, and the tx-less first response never reaches
 *    `makeClassicSwap` (doing so crashed prod at `callDataResponse.tx.gasPrice.toString()`);
 *  - the classic / non-permit path is byte-for-byte unchanged;
 *  - any response without `tx` fails with a readable error, never a TypeError.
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

/** A normalized calldata response — identical shape from the classic gateway and from the permit exchange. */
const TX = {
  to: "0x1111111254eeb25477b68fb85ed929f73a960582",
  data: "0xdeadbeef",
  value: "0",
  gas: 250000,
  gasPrice: "1500000000",
  from: WALLET,
};

/**
 * Concrete BaseWalletService whose only real behaviour is the swap orchestration under test — chain
 * switching, provider plumbing and receipt polling are stubbed so the handshake is what's exercised.
 */
class TestWalletService extends BaseWalletService {
  public sentTransactions: any[] = [];
  public signedPayloads: string[] = [];
  public statuses: { status: SwapStatus; message?: string }[] = [];
  public signatureToReturn = "0xsig-1";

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

    return this.signatureToReturn;
  }

  protected async signSolanaTransaction(): Promise<any> {
    throw new Error("not used");
  }

  protected async signSolanaVersionedTransaction(): Promise<never> {
    throw new Error("not used");
  }

  // Receipt polling is a 3s setInterval against a real provider — out of scope here.
  protected override async waitForTransaction(): Promise<boolean> {
    return true;
  }
}

const SWAP_PARAMS: SwapParams = {
  // `native` skips the classic allowance/approve preamble, which is not what these tests cover.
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
};

type FetchCall = { url: string; body: any };

/**
 * Routes the endpoints executeSwap touches. `swapCallData` may be a queue — successive `swap-calldata`
 * POSTs shift one entry, which is how the re-quote-after-expiry path is driven.
 */
function mockApi(options: {
  swapCallData: any | any[];
  permitCallData?: { status: number; body: any } | Array<{ status: number; body: any }>;
}) {
  const calls: FetchCall[] = [];
  const quotes = Array.isArray(options.swapCallData)
    ? [...options.swapCallData]
    : [options.swapCallData];
  const permits = options.permitCallData
    ? Array.isArray(options.permitCallData)
      ? [...options.permitCallData]
      : [options.permitCallData]
    : [];

  const fetchMock = vi.fn(async (url: string, init?: any) => {
    const body = init?.body ? JSON.parse(init.body) : undefined;
    calls.push({ url, body });

    if (url.includes("/trusted/spender")) {
      return { ok: true, status: 200, json: async () => ({ address: "0xspender" }) };
    }

    if (url.includes("/transaction/swap-calldata")) {
      const quote = quotes.length > 1 ? quotes.shift() : quotes[0];

      return { ok: true, status: 200, json: async () => quote };
    }

    if (url.includes("/transaction/swap-permit-calldata")) {
      const permit = (permits.length > 1 ? permits.shift() : permits[0])!;

      return { ok: permit.status < 400, status: permit.status, json: async () => permit.body };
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

/**
 * `permitData` as the BACKEND now delivers it: a complete `eth_signTypedData_v4` document. The
 * gateway's raw shape is `{ domain, types (no EIP712Domain), values }`, which v4 cannot hash — the backend
 * normalizes it (synthesizes EIP712Domain from the domain's real keys, derives primaryType, renames
 * values→message) and the frontend signs it verbatim.
 *
 * Note there is no `version` in the domain, and none in EIP712Domain: Permit2's on-chain
 * DOMAIN_SEPARATOR hashes "EIP712Domain(string name,uint256 chainId,address verifyingContract)".
 */
const PERMIT_DATA = {
  types: {
    EIP712Domain: [
      { name: "name", type: "string" },
      { name: "chainId", type: "uint256" },
      { name: "verifyingContract", type: "address" },
    ],
    PermitDetails: [
      { name: "token", type: "address" },
      { name: "amount", type: "uint160" },
      { name: "expiration", type: "uint48" },
      { name: "nonce", type: "uint48" },
    ],
    PermitSingle: [
      { name: "details", type: "PermitDetails" },
      { name: "spender", type: "address" },
      { name: "sigDeadline", type: "uint256" },
    ],
  },
  primaryType: "PermitSingle",
  domain: {
    name: "Permit2",
    chainId: 1,
    verifyingContract: "0x000000000022D473030F116dDEE9F6B43aC78BA3",
  },
  message: {
    details: {
      token: "0xA0b8",
      amount: "146150163733090291820368483271628301965593254297",
      expiration: "1900000000",
      nonce: "0",
    },
    spender: "0x66a9893cc07d91d95644aedd05d03f95e1dba8af",
    sigDeadline: "1900001800",
  },
};

function permitQuote(overrides: Record<string, unknown> = {}) {
  return {
    permitRequired: true,
    permitId: "permit-abc",
    permitData: PERMIT_DATA,
    approval: null,
    swapIntentId: "intent-123",
    qSource: "permit-gateway",
    ...overrides,
  };
}

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("executeSwap — permit-required (Permit2)", () => {
  it("signs permitData off-chain, exchanges it for calldata, and submits the swap", async () => {
    const api = mockApi({
      swapCallData: permitQuote(),
      permitCallData: { status: 200, body: { tx: { ...TX } } },
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(SWAP_PARAMS);

    expect(result).toMatchObject({ success: true });

    // The permit challenge was signed — as a signature, not a transaction.
    expect(service.signedPayloads).toHaveLength(1);

    // Exactly the swap tx went on-chain; the permit itself never did.
    expect(service.sentTransactions).toHaveLength(1);
    expect(service.sentTransactions[0].data).toBe(TX.data);

    // Second call carries EXACTLY { permitId, signature }.
    const permitCalls = api.callsTo("/transaction/swap-permit-calldata");
    expect(permitCalls).toHaveLength(1);
    expect(permitCalls[0].body).toEqual({ permitId: "permit-abc", signature: "0xsig-1" });

    expect(service.statuses.at(-1)?.status).toBe(SwapStatus.SUCCESS);
  });

  it("passes permitData to the wallet verbatim — no reshaping (invalidEIP712Hash regression)", async () => {
    mockApi({
      swapCallData: permitQuote(),
      permitCallData: { status: 200, body: { tx: { ...TX } } },
    });
    const service = new TestWalletService();

    await service.executeSwap(SWAP_PARAMS);

    // The backend hands over a v4-signable document whose digest is verified against the
    // gateway's canonical path. Any frontend re-shaping — stripping EIP712Domain, re-deriving primaryType,
    // reordering domain fields — would change that digest, so the payload must go through
    // byte-identical.
    expect(service.signedPayloads[0]).toBe(JSON.stringify(PERMIT_DATA));

    const signed = JSON.parse(service.signedPayloads[0]);
    expect(signed).toEqual(PERMIT_DATA);
    // The four members eth_signTypedData_v4 requires; their absence is what caused
    // WalletAccountSignError.invalidEIP712Hash.
    expect(Object.keys(signed).sort()).toEqual(["domain", "message", "primaryType", "types"]);
    expect(signed.types.EIP712Domain).toBeDefined();
  });

  it("records the swap against the intent id from the QUOTE (the permit exchange reissues none)", async () => {
    const api = mockApi({
      swapCallData: permitQuote(),
      permitCallData: { status: 200, body: { tx: { ...TX } } },
    });
    const service = new TestWalletService();

    await service.executeSwap(SWAP_PARAMS);

    const recordCalls = api.callsTo("/transaction/record-swap");
    expect(recordCalls).toHaveLength(1);
    expect(recordCalls[0].body.swapIntentId).toBe("intent-123");
    expect(recordCalls[0].body.externalId).toBe("0xhash-1");
  });

  it("sends the ERC20 approval before signing when the quote carries one", async () => {
    mockApi({
      swapCallData: permitQuote({
        approval: { to: "0xtoken", data: "0xapprove", gas: 60000, gasPrice: "1000000000" },
      }),
      permitCallData: { status: 200, body: { tx: { ...TX } } },
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(SWAP_PARAMS);

    expect(result).toMatchObject({ success: true });
    expect(service.sentTransactions).toHaveLength(2);
    expect(service.sentTransactions[0].data).toBe("0xapprove");
    expect(service.sentTransactions[0].from).toBe(WALLET);
    // Gas fields are hex-formatted the same way the classic approve flow does it.
    expect(service.sentTransactions[0].gasPrice).toBe("0x3b9aca00");
    expect(service.sentTransactions[1].data).toBe(TX.data);
  });

  it("gas-formats the tx returned by the permit exchange", async () => {
    mockApi({
      swapCallData: permitQuote(),
      permitCallData: { status: 200, body: { tx: { ...TX, value: "1000000000000000000" } } },
    });
    const service = new TestWalletService();

    await service.executeSwap(SWAP_PARAMS);

    const swapTx = service.sentTransactions[0];
    expect(swapTx.gasPrice).toBe("0x59682f00");
    expect(swapTx.gas).toBe("0x3d090");
    expect(swapTx.value).toBe("0xde0b6b3a7640000");
  });
});

describe("executeSwap — expired permit (410 Gone)", () => {
  it("re-quotes and re-signs the FRESH challenge rather than reusing the signature", async () => {
    const api = mockApi({
      swapCallData: [
        permitQuote({ permitId: "permit-stale", swapIntentId: "intent-1" }),
        permitQuote({
          permitId: "permit-fresh",
          // A fresh quote means a fresh sigDeadline/nonce — a different struct to sign.
          permitData: {
            ...PERMIT_DATA,
            message: { ...PERMIT_DATA.message, sigDeadline: "1900009999" },
          },
          swapIntentId: "intent-2",
        }),
      ],
      permitCallData: [
        { status: 410, body: { permitExpired: true } },
        { status: 200, body: { tx: { ...TX } } },
      ],
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(SWAP_PARAMS);

    expect(result).toMatchObject({ success: true });

    // Two quotes, two signatures over DIFFERENT payloads.
    expect(api.callsTo("/transaction/swap-calldata")).toHaveLength(2);
    expect(service.signedPayloads).toHaveLength(2);
    expect(service.signedPayloads[0]).not.toBe(service.signedPayloads[1]);

    // The stale permit id is never submitted twice; the fresh quote's id is used.
    const permitCalls = api.callsTo("/transaction/swap-permit-calldata");
    expect(permitCalls.map((c) => c.body.permitId)).toEqual(["permit-stale", "permit-fresh"]);

    // History is recorded against the intent of the quote that actually executed.
    expect(api.callsTo("/transaction/record-swap")[0].body.swapIntentId).toBe("intent-2");
  });

  it('reports a recoverable "expired" result when the re-quote expires too', async () => {
    mockApi({
      swapCallData: permitQuote(),
      permitCallData: { status: 410, body: { permitExpired: true } },
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(SWAP_PARAMS);

    expect(result).toEqual({ expired: true, success: false });
    expect(service.sentTransactions).toHaveLength(0);
  });
});

describe("executeSwap — non-permit path is unchanged", () => {
  it("submits the classic tx without signing anything or calling the permit endpoint", async () => {
    const api = mockApi({ swapCallData: { tx: { ...TX }, swapIntentId: "intent-classic" } });
    const service = new TestWalletService();

    const result = await service.executeSwap(SWAP_PARAMS);

    expect(result).toMatchObject({ success: true });
    // The swapIntentId + external tx hash are surfaced so the UI can hand the swap to the
    // persistent status tracker (same-chain → externalId is the tx hash, no orderHash).
    expect(result.swapIntentId).toBe("intent-classic");
    expect(result.externalId).toBe("0xhash-1");
    expect(result.orderHash).toBeUndefined();
    expect(service.signedPayloads).toHaveLength(0);
    expect(api.callsTo("/transaction/swap-permit-calldata")).toHaveLength(0);
    expect(service.sentTransactions).toHaveLength(1);
    expect(service.sentTransactions[0].gasPrice).toBe("0x59682f00");
    expect(api.callsTo("/transaction/record-swap")[0].body.swapIntentId).toBe("intent-classic");
  });

  it("treats permitRequired: false exactly like an absent flag", async () => {
    const api = mockApi({
      swapCallData: { permitRequired: false, tx: { ...TX }, swapIntentId: "intent-classic" },
    });
    const service = new TestWalletService();

    const result = await service.executeSwap(SWAP_PARAMS);

    expect(result).toMatchObject({ success: true });
    expect(service.signedPayloads).toHaveLength(0);
    expect(api.callsTo("/transaction/swap-permit-calldata")).toHaveLength(0);
  });
});

describe("executeSwap — response without tx", () => {
  it("fails gracefully instead of throwing a TypeError on tx.gasPrice", async () => {
    mockApi({ swapCallData: { swapIntentId: "intent-broken" } });
    const service = new TestWalletService();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await service.executeSwap(SWAP_PARAMS);

    expect(result).toEqual({ uncaughtError: true, success: false });
    expect(service.sentTransactions).toHaveLength(0);
    expect(service.statuses.at(-1)?.status).toBe(SwapStatus.ERROR);

    // The logged cause names the missing calldata, not "cannot read properties of undefined".
    const logged = consoleError.mock.calls.flat().find((a) => a instanceof Error) as Error;
    expect(logged.message).toContain("no `tx`");
    expect(logged.message).not.toMatch(/cannot read propert/i);
  });

  it("fails gracefully when a permit-required response is missing permitId/permitData", async () => {
    mockApi({ swapCallData: { permitRequired: true, swapIntentId: "intent-broken" } });
    const service = new TestWalletService();
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await service.executeSwap(SWAP_PARAMS);

    expect(result).toEqual({ uncaughtError: true, success: false });
    expect(service.signedPayloads).toHaveLength(0);
    expect(service.sentTransactions).toHaveLength(0);
  });
});
