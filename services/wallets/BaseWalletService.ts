import { type Transaction, VersionedTransaction } from "@solana/web3.js";
import { BrowserProvider, type Eip1193Provider } from "ethers";

import {
  fetchApprovalTransaction,
  fetchPermitSwapCallData,
  fetchSwapCallData,
  fetchTrustedSpender,
  recordSwap,
  submitCrossChainOrder,
} from "@/services/api/transactions";
import {
  isAllowanceTooLow,
  resolveRecipient,
  toWalletTransaction,
  transferEvmToken,
  waitForTransaction,
} from "@/services/wallets/evm-transactions";
import {
  broadcastSolanaSwap,
  buildSolanaTransfer,
  createSolanaConnection,
  parseSolanaSwapTransaction,
} from "@/services/wallets/solana-transactions";
import { SwapFailedError, toSwapFailure } from "@/services/wallets/swap-failure";
import { SOLANA_CHAIN_ID } from "@/shared";
import type {
  SubmitCrossChainNativeOrderBody,
  SubmitCrossChainOrderBody,
} from "@/types/submit-cross-chain-order";
import {
  type SendTokenParams,
  type StatusUpdate,
  type SwapExecuteResult,
  type SwapParams,
  SwapStatus,
} from "@/types/swap";
import type { EvmTransactionRequest, SwapCallData } from "@/types/swap-calldata";
import { sleep } from "@/utils/sleep";
import { classifySwapError } from "@/utils/swap-errors";
import { toastError, toastInfo, toastSuccess } from "@/utils/toast";

/** A permit is only valid as long as its quote. When it expires we ask for a new one, this many times. */
const PERMIT_EXPIRED_RETRY_LIMIT = 1;

/** Pause between consecutive backend calls of one swap. */
const API_CALL_PAUSE_MS = 1000;

/**
 * The steps of a swap and a transfer, shared by every wallet. A connector only has to supply its
 * provider, its signing calls and the way it switches networks.
 */
abstract class BaseWalletService {
  public accounts: string[] = [];
  public connected = false;

  private statusCallback?: (update: StatusUpdate) => void;
  private translate: (key: string) => string = (key) => key;

  public abstract connect(): Promise<boolean>;
  public abstract ensureCorrectChain(chainId: number, isSilent: boolean): Promise<void>;
  protected abstract getProvider(): Eip1193Provider;
  protected abstract signSolanaTransaction(transaction: Transaction): Promise<Transaction>;
  protected abstract signSolanaVersionedTransaction(
    transaction: VersionedTransaction
  ): Promise<VersionedTransaction>;

  public setStatusCallback(callback: (update: StatusUpdate) => void): void {
    this.statusCallback = callback;
  }

  public setTranslations(translate: (key: string) => string): void {
    this.translate = translate;
  }

  public getAccounts(): string[] {
    return this.accounts;
  }

  protected getTranslation(key: string): string {
    return this.translate(key);
  }

  protected updateStatus(status: SwapStatus, message?: string): void {
    this.statusCallback?.({ status, message });
  }

  protected showProgress(messageKey: string): void {
    this.updateStatus(SwapStatus.REQUESTED, this.getTranslation(messageKey));
  }

  /** Connectors whose session spans several networks override this to pick the right one. */
  protected getProviderForChain(_chainId: number): Eip1193Provider {
    return this.getProvider();
  }

  /**
   * A session can have no EVM side at all, for example when only a Solana wallet is connected.
   * ethers reports that as an unhelpful `INVALID_ARGUMENT`, so it is caught here first.
   */
  protected requireEip1193Provider(provider: Eip1193Provider | null | undefined): Eip1193Provider {
    if (!provider || typeof provider.request !== "function") {
      throw new Error(
        "No EVM wallet connection is active: the current wallet session has no EVM (eip155) provider. " +
          "Reconnect with an EVM-capable wallet (or approve the Ethereum connection in your wallet) and retry."
      );
    }

    return provider;
  }

  private createBrowserProvider(chainId: number): BrowserProvider {
    return new BrowserProvider(this.requireEip1193Provider(this.getProviderForChain(chainId)));
  }

  protected async sendTransaction(
    provider: BrowserProvider,
    transaction: EvmTransactionRequest
  ): Promise<string> {
    const transactionHash = await provider.send("eth_sendTransaction", [transaction]);
    if (!transactionHash) throw new Error("The wallet returned no transaction hash");

    return transactionHash;
  }

  protected async signTypedData(
    provider: BrowserProvider,
    walletAddress: string,
    typedData: string
  ): Promise<string> {
    return provider.send("eth_signTypedData_v4", [walletAddress, typedData]);
  }

  protected async waitForTransaction(
    provider: BrowserProvider,
    transactionHash: string
  ): Promise<boolean> {
    return waitForTransaction(provider, transactionHash);
  }

  protected async needsApproval(params: SwapParams, spenderAddress: string): Promise<boolean> {
    return isAllowanceTooLow(
      this.requireEip1193Provider(this.getProviderForChain(params.fromChainId)),
      params.swapFromContractAddress,
      params.walletAddress,
      spenderAddress,
      params.swapFromAmount
    );
  }

  public async executeSwap(params: SwapParams): Promise<SwapExecuteResult> {
    const isFromSolana = params.fromChainId === SOLANA_CHAIN_ID;
    const isCrossChain = params.fromChainId !== params.toChainId;

    try {
      await this.ensureCorrectChain(params.fromChainId, false);

      if (!isFromSolana && params.swapFromContractAddress !== "native") {
        await this.approveSpendingIfNeeded(params);
      }

      await sleep(API_CALL_PAUSE_MS);
      this.showProgress("SwapConfirmation.messages.requesting");

      let callData = await fetchSwapCallData(params);

      if (callData.permitRequired && !isFromSolana && !isCrossChain) {
        callData = await this.signPermit(params, callData);
      }

      const externalId = await this.submitSwap(params, callData);

      return await this.completeSwap(callData.swapIntentId, externalId, isCrossChain);
    } catch (error) {
      console.error("[executeSwap] failed:", error);

      const { userMessage, isTranslated, details } = toSwapFailure(error);
      this.updateStatus(
        SwapStatus.ERROR,
        isTranslated ? userMessage : this.getTranslation(userMessage)
      );

      return { success: false, ...details };
    }
  }

  private async approveSpendingIfNeeded(params: SwapParams): Promise<void> {
    const spenderAddress = await fetchTrustedSpender(params.fromChainId);
    await sleep(API_CALL_PAUSE_MS);

    if (!(await this.needsApproval(params, spenderAddress))) return;

    this.showProgress("SwapConfirmation.messages.approval.requesting");

    const { transaction, errorMessage } = await fetchApprovalTransaction(
      params.fromChainId,
      params.swapFromContractAddress
    );

    if (!transaction) {
      throw errorMessage
        ? new SwapFailedError(errorMessage, { uncaughtError: true }, true)
        : new SwapFailedError("SwapConfirmation.messages.approval.failed");
    }

    await sleep(API_CALL_PAUSE_MS);
    await this.sendApproval(params, transaction);
  }

  private async sendApproval(
    { fromChainId, walletAddress }: SwapParams,
    approval: EvmTransactionRequest
  ): Promise<void> {
    const provider = this.createBrowserProvider(fromChainId);
    const transactionHash = await this.sendTransaction(
      provider,
      toWalletTransaction({ ...approval, from: walletAddress })
    );

    this.showProgress("SwapConfirmation.messages.waiting");

    if (!(await this.waitForTransaction(provider, transactionHash))) {
      throw new SwapFailedError("SwapConfirmation.messages.approval.failed");
    }

    this.showProgress("SwapConfirmation.messages.approval.confirmed");
  }

  /**
   * Some gateways need an off-chain Permit2 signature before they can build the swap. The signature
   * belongs to one quote, so an expired permit means a new quote and a new signature.
   */
  private async signPermit(params: SwapParams, quote: SwapCallData): Promise<SwapCallData> {
    let callData = quote;

    for (let attempt = 0; attempt <= PERMIT_EXPIRED_RETRY_LIMIT; attempt++) {
      if (attempt > 0) {
        this.showProgress("SwapConfirmation.messages.requesting");
        callData = await fetchSwapCallData(params);
      }

      // The approval sent on the first attempt may already cover the new quote.
      if (!callData.permitRequired) return callData;

      const { permitId, permitData, approval, swapIntentId } = callData;

      if (!permitId || !permitData) {
        throw new Error("Permit-required swap response is missing `permitId` / `permitData`");
      }

      if (approval) {
        this.showProgress("SwapConfirmation.messages.approval.requesting");
        await this.sendApproval(params, approval);
      }

      this.showProgress("SwapConfirmation.messages.signing");

      // Signed exactly as received: any change to the document would invalidate the signature.
      const signature = await this.signTypedData(
        this.createBrowserProvider(params.fromChainId),
        params.walletAddress,
        JSON.stringify(permitData)
      );
      const swap = await fetchPermitSwapCallData(permitId, signature);

      // The swap keeps the id of the quote it was signed for.
      if (swap) return { ...swap, swapIntentId };
    }

    throw new SwapFailedError("SwapConfirmation.messages.expired", { expired: true });
  }

  /** Signs and sends the swap. Resolves to its on-chain reference. */
  private async submitSwap(
    params: SwapParams,
    callData: SwapCallData
  ): Promise<string | undefined> {
    const isCrossChain = params.fromChainId !== params.toChainId;

    if (params.fromChainId === SOLANA_CHAIN_ID) {
      const signature = await this.sendSolanaSwap(callData);
      if (!isCrossChain) return signature;

      await this.submitSolanaOrder(params, callData, signature);

      return callData.orderHash;
    }

    if (isCrossChain) {
      await this.submitEvmOrder(params, callData);

      return callData.orderHash;
    }

    return this.sendEvmSwap(params, callData);
  }

  private async completeSwap(
    swapIntentId: string | null | undefined,
    externalId: string | undefined,
    isCrossChain: boolean
  ): Promise<SwapExecuteResult> {
    if (swapIntentId) await recordSwap(swapIntentId, externalId);

    this.updateStatus(
      SwapStatus.SUCCESS,
      isCrossChain ? this.getTranslation("SwapConfirmation.messages.crossChain.success") : undefined
    );

    // Without an intent id the backend cannot report on the swap, so there is nothing to follow.
    if (!swapIntentId) return { success: true };

    return {
      success: true,
      swapIntentId,
      ...(externalId && { externalId }),
      ...(externalId && isCrossChain && { orderHash: externalId }),
    };
  }

  private async sendEvmSwap(params: SwapParams, { tx }: SwapCallData): Promise<string> {
    if (!tx) throw new Error("Swap calldata response has no `tx` — nothing to submit");

    this.showProgress("SwapConfirmation.messages.signing");

    return this.sendTransaction(
      this.createBrowserProvider(params.fromChainId),
      toWalletTransaction(tx)
    );
  }

  private async sendSolanaSwap(callData: SwapCallData): Promise<string> {
    const transaction = parseSolanaSwapTransaction(callData);

    this.showProgress("SwapConfirmation.messages.signing");

    const signedTransaction =
      transaction instanceof VersionedTransaction
        ? await this.signSolanaVersionedTransaction(transaction)
        : await this.signSolanaTransaction(transaction);
    const signature = await broadcastSolanaSwap(signedTransaction.serialize());

    toastSuccess(this.getTranslation("SwapConfirmation.status.submitted"));

    return signature;
  }

  private async submitEvmOrder(params: SwapParams, callData: SwapCallData): Promise<void> {
    if (callData.executionMode === "onchain-tx") {
      return this.submitNativeOrder(params, callData);
    }

    if (callData.nativeCrossChainUnsupported) {
      throw new SwapFailedError("SwapConfirmation.messages.crossChain.nativeUnsupported", {
        nativeCrossChainUnsupported: true,
        chainId: Number(callData.chainId ?? params.fromChainId),
      });
    }

    const { typedData, extension, quoteId, sh } = callData;
    // Older gateways do not send the mode at all.
    const executionMode = callData.executionMode ?? "intent-signature";

    if (executionMode !== "intent-signature" || !typedData || !quoteId || !sh) {
      throw new Error(
        `Cross-chain swap: unsupported executionMode "${executionMode}" or incomplete order`
      );
    }

    this.showProgress("SwapConfirmation.messages.signing");

    const signature = await this.signTypedData(
      this.createBrowserProvider(params.fromChainId),
      params.walletAddress,
      JSON.stringify(typedData)
    );
    await sleep(API_CALL_PAUSE_MS);

    await this.submitOrder({
      order: typedData.message,
      signature,
      srcChainId: Number(params.fromChainId),
      dstChainId: Number(params.toChainId),
      extension,
      quoteId,
      sh,
    });
  }

  /**
   * A native token cannot be sold with a signature alone: one transaction wraps it, deploys the
   * escrow and opens the order. The backend already has the order, so it only needs the quote id.
   */
  private async submitNativeOrder(
    { fromChainId, walletAddress }: SwapParams,
    { tx, quoteId }: SwapCallData
  ): Promise<void> {
    if (!tx || !quoteId) {
      throw new Error("Native cross-chain onchain-tx response is missing `tx` or `quoteId`");
    }

    this.showProgress("SwapConfirmation.messages.signing");

    const { to, data, value, gas, gasPrice } = tx;
    const provider = this.createBrowserProvider(fromChainId);
    const transactionHash = await this.sendTransaction(
      provider,
      toWalletTransaction({ to, data, value, gas, gasPrice, from: walletAddress })
    );

    this.showProgress("SwapConfirmation.messages.waiting");

    if (!(await this.waitForTransaction(provider, transactionHash))) {
      throw new Error("The transaction that opens the cross-chain order failed");
    }

    await this.submitOrder({
      quoteId,
      srcChainId: Number(fromChainId),
      executionMode: "onchain-tx",
    });
  }

  /** The Solana escrow is already on-chain at this point; its signature proves the order. */
  private async submitSolanaOrder(
    params: SwapParams,
    { order, quoteId, sh }: SwapCallData,
    signature: string
  ): Promise<void> {
    if (!order || !quoteId || !sh) {
      throw new Error("Solana cross-chain response is missing `order`, `quoteId` or `sh`");
    }

    await this.submitOrder({
      order,
      signature,
      srcChainId: Number(params.fromChainId),
      dstChainId: Number(params.toChainId),
      quoteId,
      sh,
    });
  }

  private async submitOrder(
    order: SubmitCrossChainOrderBody | SubmitCrossChainNativeOrderBody
  ): Promise<void> {
    if (!(await submitCrossChainOrder(order))) {
      throw new Error("The backend did not accept the cross-chain order");
    }
  }

  /** Connectors that need another approval before they can sign on Solana override this. */
  public async ensureSolanaSigningReady(): Promise<boolean> {
    return true;
  }

  public async sendToken(params: SendTokenParams): Promise<string> {
    await this.switchChainForTransfer(params.chainId);

    const provider = this.createBrowserProvider(params.chainId);
    const recipientAddress = await resolveRecipient(provider, params.recipientAddress);

    toastInfo(this.getTranslation("SendTab.sendingTransaction"));

    try {
      const transactionHash = await transferEvmToken(provider, recipientAddress, params);
      toastSuccess(this.getTranslation("SwapConfirmation.status.submitted"));

      return transactionHash;
    } catch (error) {
      this.showTransferError(error);
      throw error;
    }
  }

  public async sendSolanaToken(params: SendTokenParams, senderAddress: string): Promise<string> {
    await this.switchChainForTransfer(params.chainId);

    const connection = createSolanaConnection();
    const { transaction, blockhash, lastValidBlockHeight } = await buildSolanaTransfer(
      connection,
      senderAddress,
      params
    );

    toastInfo(this.getTranslation("SendTab.sendingTransaction"));

    try {
      const signedTransaction = await this.signSolanaTransaction(transaction);
      params.onSubmitted?.();

      const signature = await connection.sendRawTransaction(signedTransaction.serialize());
      await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        "confirmed"
      );
      toastSuccess(this.getTranslation("SwapConfirmation.status.submitted"));

      return signature;
    } catch (error) {
      this.showTransferError(error, error instanceof Error ? error.message : undefined);
      throw error;
    }
  }

  /** The wallet signs on whichever network is active, so it has to be switched before anything else. */
  private async switchChainForTransfer(chainId: number): Promise<void> {
    try {
      await this.ensureCorrectChain(chainId, true);
    } catch (error) {
      toastError(this.getTranslation("SwapConfirmation.chain.cantSwitch"));
      throw error;
    }
  }

  private showTransferError(error: unknown, fallbackMessage?: string): void {
    const category = classifySwapError(error);

    if (category === "rejected") {
      toastError(this.getTranslation("transactionRejected"));
    } else if (category === "insufficientFunds") {
      toastError(this.getTranslation("insufficientFunds"));
    } else {
      toastError(fallbackMessage || this.getTranslation("transactionFailed"));
    }
  }
}

export default BaseWalletService;
