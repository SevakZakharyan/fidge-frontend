import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * TON swap execution + identifier surfacing for the status tracker.
 *
 * TON runs its own `executeSwap` (TON Connect, no ethers/allowance). It surfaces the `swapIntentId`
 * so the pill can track the swap, but NO `externalId` — TON Connect returns no usable on-chain hash
 * client-side. Also covers the typed backend-failure mapping.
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

import TonWalletService from "../TonWalletService";

type FetchCall = { url: string; body: any };

function mockApi(swapCallData: any) {
  const calls: FetchCall[] = [];
  const fetchMock = vi.fn(async (url: string, init?: any) => {
    const body = init?.body ? JSON.parse(init.body) : undefined;
    calls.push({ url, body });

    if (url.includes("/transaction/swap-calldata")) {
      return { ok: true, status: 200, json: async () => swapCallData };
    }
    if (url.includes("/transaction/record-swap")) {
      return { ok: true, status: 201, json: async () => ({}) };
    }

    throw new Error(`Unexpected fetch: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);

  return { calls, callsTo: (fragment: string) => calls.filter((c) => c.url.includes(fragment)) };
}

function makeService(sendTransaction = vi.fn(async (_tx: any) => ({ boc: "ok" }))) {
  const service = new TonWalletService();
  service.setTranslations((key: string) => key);
  service.setStatusCallback(() => {});
  const tonConnectUI = {
    connected: true,
    account: { address: "EQmaker" },
    sendTransaction,
    disconnect: vi.fn(),
  };
  service.initTonConnect(tonConnectUI as never);

  return { service, sendTransaction };
}

const TON_CALLDATA = (overrides: Record<string, unknown> = {}) => ({
  ton: {
    messages: [
      {
        targetAddress: "EQtarget",
        sendAmountInNanoTon: "100000000",
        payloadHex: "abcd",
        jettonWalletStateInitHex: "ef01",
      },
    ],
  },
  swapIntentId: "ton-intent-1",
  ...overrides,
});

const TON_PARAMS = {
  swapFromContractAddress: "ton-native",
  swapToContractAddress: "jetton-usdt",
  swapFromAmount: "5",
  swapToAmount: "5",
  fromChainId: 9999,
  toChainId: 9999,
  maxSlippage: 1,
  autoMaxSlippage: false,
  walletAddress: "EQmaker",
  transactionDeadline: 20,
} as never;

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("TonWalletService.executeSwap", () => {
  it("sends the TON Connect messages and surfaces swapIntentId with NO externalId", async () => {
    const api = mockApi(TON_CALLDATA());
    const { service, sendTransaction } = makeService();

    const result = await service.executeSwap(TON_PARAMS);

    expect(result).toEqual({ success: true, swapIntentId: "ton-intent-1" });
    expect(result).not.toHaveProperty("externalId");

    // The hex payloads were mapped to base64 TON Connect messages and sent.
    expect(sendTransaction).toHaveBeenCalledTimes(1);
    const sent = sendTransaction.mock.calls[0][0];
    expect(sent.messages[0].address).toBe("EQtarget");
    expect(sent.messages[0].amount).toBe("100000000");
    expect(sent.messages[0].payload).toBe(Buffer.from("abcd", "hex").toString("base64"));

    // Recorded against the intent id, with no externalId (TON has no client-side hash).
    const record = api.callsTo("/transaction/record-swap")[0];
    expect(record.body.swapIntentId).toBe("ton-intent-1");
    expect(record.body.externalId).toBeUndefined();
  });

  it("surfaces swapIntentId: null when the gateway issued none", async () => {
    mockApi(TON_CALLDATA({ swapIntentId: undefined }));
    const { service } = makeService();

    const result = await service.executeSwap(TON_PARAMS);
    expect(result).toEqual({ success: true, swapIntentId: null });
  });

  it("maps a tokenNotSupported calldata failure without sending anything", async () => {
    const { service, sendTransaction } = makeService();
    mockApi({ tokenNotSupported: true });

    const result = await service.executeSwap(TON_PARAMS);

    expect(result).toEqual({ success: false, tokenNotSupported: true });
    expect(sendTransaction).not.toHaveBeenCalled();
  });

  it("reports uncaughtError when the wallet rejects (and never records the swap)", async () => {
    const api = mockApi(TON_CALLDATA());
    const { service } = makeService(
      vi.fn(async () => {
        throw new Error("user rejected");
      })
    );

    const result = await service.executeSwap(TON_PARAMS);

    expect(result).toEqual({ success: false, uncaughtError: true });
    expect(api.callsTo("/transaction/record-swap")).toHaveLength(0);
  });
});
