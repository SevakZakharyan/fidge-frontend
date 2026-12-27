import BigNumber from "bignumber.js";
import type { Eip1193Provider } from "ethers";

import { DEMO_CHAINS } from "@/demo/data/chains";
import { findDemoToken, type DemoToken } from "@/demo/data/tokens";
import { buildDemoQuote, demoNetworkCost } from "@/demo/quote";
import {
  approveToken,
  canAfford,
  getDemoState,
  hasTokenApproval,
  sendTokens,
  submitSwap,
  updateDemoState,
} from "@/demo/state";
import { requestDemoApproval } from "@/demo/wallet/approval-request";
import BaseWalletService from "@/services/wallets/BaseWalletService";
import {
  type SendTokenParams,
  type SwapExecuteResult,
  type SwapParams,
  SwapStatus,
} from "@/types/swap";
import { isEvmChainId } from "@/utils/dest-chain-visibility";
import { formatNumber } from "@/utils/number-format";
import { sleep } from "@/utils/sleep";
import { toastError, toastInfo, toastSuccess } from "@/utils/toast";

const STEP_DELAY_MS = { short: 700, confirmation: 1800 };

const randomHex = (byteLength: number): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(byteLength)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

const shortenRecipient = (recipient: string): string =>
  recipient.length > 14 ? `${recipient.slice(0, 6)}…${recipient.slice(-4)}` : recipient;

const networkName = (chainId: number): string =>
  DEMO_CHAINS.find((chain) => chain.chainId === chainId)?.name ?? "";

/**
 * Stands in for every wallet connector in demo mode. It only edits local demo data: the signing hooks
 * throw, so no code path here can reach a wallet, sign a message or broadcast a transaction.
 */
class DemoWalletService extends BaseWalletService {
  private static instance: DemoWalletService;
  readonly sdk = null;

  static getInstance(): DemoWalletService {
    if (!DemoWalletService.instance) {
      DemoWalletService.instance = new DemoWalletService();
    }

    return DemoWalletService.instance;
  }

  public async connect(): Promise<boolean> {
    return true;
  }

  public async disconnect(): Promise<void> {}

  public resetConnection(): void {}

  public async switchToChainType(): Promise<void> {}

  public async ensureCorrectChain(): Promise<void> {}

  public override async executeSwap(params: SwapParams): Promise<SwapExecuteResult> {
    const result = buildDemoQuote(params);

    if (!result.ok) {
      this.updateStatus(SwapStatus.ERROR, this.getTranslation("SwapConfirmation.status.error"));

      return { success: false, ...result.error };
    }

    const { fromToken, toToken, quote } = result;
    const isCrossChain = params.fromChainId !== params.toChainId;
    const isNativeSell = fromToken.contractAddress === "native";

    if (
      !isNativeSell &&
      isEvmChainId(params.fromChainId) &&
      !(await this.approveSpending(fromToken, params.fromChainId))
    ) {
      return { success: false, uncaughtError: true };
    }

    this.updateStatus(
      SwapStatus.REQUESTED,
      this.getTranslation("SwapConfirmation.messages.requesting")
    );
    await sleep(STEP_DELAY_MS.short);
    this.updateStatus(
      SwapStatus.REQUESTED,
      this.getTranslation("SwapConfirmation.messages.signing")
    );

    const isApproved = await requestDemoApproval({
      action: "swap",
      values: {
        from: `${formatNumber(params.swapFromAmount)} ${fromToken.symbol}`,
        to: `${formatNumber(quote.destAmount)} ${toToken.symbol}`,
      },
      network: networkName(params.fromChainId),
    });

    if (!isApproved) {
      this.updateStatus(
        SwapStatus.ERROR,
        this.getTranslation("SwapConfirmation.messages.rejected.byUser")
      );

      return { success: false, uncaughtError: true };
    }

    this.updateStatus(
      SwapStatus.REQUESTED,
      this.getTranslation("SwapConfirmation.messages.broadcasting")
    );
    await sleep(STEP_DELAY_MS.confirmation);

    // Cross-chain intents are gasless, matching the zero network cost shown for them.
    const networkCost = isCrossChain ? new BigNumber(0) : demoNetworkCost(fromToken.platform);

    if (!canAfford(getDemoState(), fromToken, params.swapFromAmount, networkCost)) {
      this.updateStatus(
        SwapStatus.ERROR,
        this.getTranslation("SwapConfirmation.messages.insufficientFunds")
      );

      return { success: false, insufficientFunds: true };
    }

    const swapIntentId = `demo-${randomHex(8)}`;
    const hash = `0x${randomHex(32)}`;

    updateDemoState((state) =>
      submitSwap(state, {
        swapIntentId,
        hash,
        fromToken,
        toToken,
        fromAmount: params.swapFromAmount,
        toAmount: quote.destAmount,
        networkCost,
        now: Date.now(),
      })
    );
    this.updateStatus(SwapStatus.SUCCESS);

    return { success: true, swapIntentId, externalId: hash, orderHash: isCrossChain ? hash : null };
  }

  public override async sendToken(params: SendTokenParams): Promise<string> {
    return this.simulateTransfer(params);
  }

  public override async sendSolanaToken(params: SendTokenParams): Promise<string> {
    return this.simulateTransfer(params);
  }

  protected getProvider(): Eip1193Provider {
    throw this.signingDisabled();
  }

  protected async sendTransaction(): Promise<string> {
    throw this.signingDisabled();
  }

  protected async signTypedData(): Promise<string> {
    throw this.signingDisabled();
  }

  protected async signSolanaTransaction(): Promise<never> {
    throw this.signingDisabled();
  }

  protected async signSolanaVersionedTransaction(): Promise<never> {
    throw this.signingDisabled();
  }

  private signingDisabled(): Error {
    return new Error("Signing is disabled in demo mode");
  }

  private async approveSpending(token: DemoToken, chainId: number): Promise<boolean> {
    if (hasTokenApproval(getDemoState(), token)) {
      return true;
    }

    this.updateStatus(
      SwapStatus.REQUESTED,
      this.getTranslation("SwapConfirmation.messages.approval.requesting")
    );

    const isApproved = await requestDemoApproval({
      action: "approveToken",
      values: { symbol: token.symbol },
      network: networkName(chainId),
    });

    if (!isApproved) {
      this.updateStatus(
        SwapStatus.ERROR,
        this.getTranslation("SwapConfirmation.messages.approval.rejectedByUser")
      );

      return false;
    }

    this.updateStatus(
      SwapStatus.REQUESTED,
      this.getTranslation("SwapConfirmation.messages.waiting")
    );
    await sleep(STEP_DELAY_MS.confirmation);
    updateDemoState((state) => approveToken(state, token));
    this.updateStatus(
      SwapStatus.REQUESTED,
      this.getTranslation("SwapConfirmation.messages.approval.confirmed")
    );
    await sleep(STEP_DELAY_MS.short);

    return true;
  }

  private async simulateTransfer(params: SendTokenParams): Promise<string> {
    const token = findDemoToken(params.chainId, params.tokenAddress);

    if (!token) {
      toastError(this.getTranslation("tokenNotSupported"));
      throw new Error("Token is not part of the demo");
    }

    const canSend = () =>
      canAfford(getDemoState(), token, params.amount, demoNetworkCost(token.platform));

    if (!canSend()) {
      toastError(this.getTranslation("insufficientFunds"));
      throw new Error("Insufficient demo balance");
    }

    toastInfo(this.getTranslation("SendTab.sendingTransaction"));

    const isApproved = await requestDemoApproval({
      action: "send",
      values: {
        amount: `${formatNumber(params.amount)} ${token.symbol}`,
        recipient: shortenRecipient(params.recipientAddress),
      },
      network: networkName(params.chainId),
    });

    if (!isApproved) {
      toastError(this.getTranslation("transactionRejected"));
      throw new Error("Demo transfer rejected");
    }

    params.onSubmitted?.();
    await sleep(STEP_DELAY_MS.confirmation);

    const hash = `0x${randomHex(32)}`;

    updateDemoState((state) =>
      sendTokens(state, { hash, token, amount: params.amount, now: Date.now() })
    );
    toastSuccess(this.getTranslation("SwapConfirmation.status.submitted"));

    return hash;
  }
}

export default DemoWalletService;
