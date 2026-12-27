import { BrowserProvider } from "ethers";
import { Keypair, Transaction } from "@solana/web3.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const solana = vi.hoisted(() => ({
  transferAmounts: [] as bigint[],
  getMint: vi.fn(async () => ({ decimals: 6 })),
}));

vi.mock("@solana/spl-token", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@solana/spl-token")>()),
  getAccount: vi.fn(async () => ({})),
  getMint: solana.getMint,
  createTransferInstruction: vi.fn((_from, _to, _owner, amount: bigint) => {
    solana.transferAmounts.push(amount);

    return { keys: [], programId: null, data: null };
  }),
}));

vi.mock("@solana/web3.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@solana/web3.js")>()),
  Connection: class {
    getLatestBlockhash = async () => ({ blockhash: "blockhash", lastValidBlockHeight: 1 });
    sendRawTransaction = async () => "signature";
    confirmTransaction = async () => ({});
  },
}));

vi.mock("@/utils/sleep", () => ({
  sleep: vi.fn(async () => {}),
}));
vi.mock("@/utils/toast", () => ({
  toastError: vi.fn(),
  toastInfo: vi.fn(),
  toastSuccess: vi.fn(),
}));

import { SwapStatus, type SwapParams } from "@/types/swap";
import BaseWalletService from "../BaseWalletService";

class TestWalletService extends BaseWalletService {
  public errorMessages: (string | undefined)[] = [];

  constructor() {
    super();
    this.setStatusCallback(({ status, message }) => {
      if (status === SwapStatus.ERROR) this.errorMessages.push(message);
    });
  }

  public async connect() {
    return true;
  }

  public async ensureCorrectChain() {}

  protected getProvider() {
    return { request: async () => null as never };
  }

  protected async sendTransaction(_provider: BrowserProvider) {
    return "0xhash";
  }

  protected async signTypedData() {
    return "0xsignature";
  }

  protected async signSolanaTransaction() {
    return { serialize: () => new Uint8Array() } as unknown as Transaction;
  }

  protected async signSolanaVersionedTransaction(): Promise<never> {
    throw new Error("not used");
  }

  protected override async needsApproval() {
    return true;
  }
}

const TOKEN_SWAP: SwapParams = {
  swapFromContractAddress: "0xtoken",
  swapToContractAddress: "native",
  swapFromAmount: "10",
  swapToAmount: "1",
  fromChainId: 1,
  toChainId: 1,
  maxSlippage: 1,
  autoMaxSlippage: false,
  walletAddress: "0xwallet",
  transactionDeadline: 20,
};

const stubApproval = (ok: boolean, body: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.includes("/trusted/spender")
        ? { ok: true, json: async () => ({ address: "0xspender" }) }
        : { ok, status: ok ? 200 : 422, json: async () => body }
    )
  );

describe("token approval", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the reason the backend gave when it cannot build the approval", async () => {
    stubApproval(false, { message: "Token is paused" });
    const service = new TestWalletService();

    await expect(service.executeSwap(TOKEN_SWAP)).resolves.toMatchObject({ success: false });
    expect(service.errorMessages).toEqual(["Token is paused"]);
  });

  it("fails cleanly when the approval response is empty", async () => {
    stubApproval(true, null);
    const service = new TestWalletService();

    await expect(service.executeSwap(TOKEN_SWAP)).resolves.toMatchObject({ success: false });
    expect(service.errorMessages).toEqual(["SwapConfirmation.messages.approval.failed"]);
  });
});

describe("sendSolanaToken", () => {
  const sender = Keypair.generate().publicKey.toBase58();
  const transfer = {
    tokenAddress: Keypair.generate().publicKey.toBase58(),
    recipientAddress: Keypair.generate().publicKey.toBase58(),
    amount: "1.5",
    chainId: 501,
  };

  beforeEach(() => {
    solana.transferAmounts.length = 0;
    solana.getMint.mockClear();
  });

  it("reads the decimals from the token mint when they are unknown", async () => {
    await new TestWalletService().sendSolanaToken(transfer, sender);

    expect(solana.transferAmounts).toEqual([BigInt(1_500_000)]);
  });

  it("uses the given decimals without asking the network", async () => {
    await new TestWalletService().sendSolanaToken({ ...transfer, decimals: 9 }, sender);

    expect(solana.transferAmounts).toEqual([BigInt(1_500_000_000)]);
    expect(solana.getMint).not.toHaveBeenCalled();
  });

  it("sends nothing when the token mint cannot be read", async () => {
    solana.getMint.mockRejectedValueOnce(new Error("mint not found"));

    await expect(new TestWalletService().sendSolanaToken(transfer, sender)).rejects.toThrow(
      "mint not found"
    );
    expect(solana.transferAmounts).toEqual([]);
  });
});
