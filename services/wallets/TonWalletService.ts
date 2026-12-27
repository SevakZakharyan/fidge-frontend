import type { Eip1193Provider } from "ethers";
import type { TonConnectUI } from "@tonconnect/ui-react";

import { fetchSwapCallData, recordSwap } from "@/services/api/transactions";
import BaseWalletService from "@/services/wallets/BaseWalletService";
import { type SwapExecuteResult, type SwapParams, SwapStatus } from "@/types/swap";
import type { SwapCallData } from "@/types/swap-calldata";

/** TON Connect transaction validity window (seconds) — how long the user has to approve in the wallet. */
const TON_TX_VALID_FOR_SECONDS = 360;

/** One message in a TON Connect `sendTransaction` request. */
interface TonConnectMessage {
  address: string;
  amount: string;
  payload?: string;
  stateInit?: string;
}

/**
 * TON swaps through TON Connect (Tonkeeper, Tonhub, …). TON has no token approvals and does not use
 * ethers, so this service has its own `executeSwap` and never reaches the EVM and Solana signing hooks.
 */
class TonWalletService extends BaseWalletService {
  private static instance: TonWalletService;
  private tonConnectUI: TonConnectUI | null = null;

  static getInstance(): TonWalletService {
    if (!TonWalletService.instance) {
      TonWalletService.instance = new TonWalletService();
    }

    return TonWalletService.instance;
  }

  /** `TonConnectUI` only exists inside React, so `TonConnectContext` passes it in on mount. */
  initTonConnect(tonConnectUI: TonConnectUI): void {
    this.tonConnectUI = tonConnectUI;
  }

  public async connect(): Promise<boolean> {
    const tonConnectUI = this.tonConnectUI;
    if (!tonConnectUI) {
      return false;
    }
    if (tonConnectUI.connected) {
      this.connected = true;
      this.syncAccountsFromTonConnect();

      return true;
    }
    // Connection itself is driven reactively by the TON Connect modal/button; here we just open it.
    await tonConnectUI.openModal();
    this.connected = tonConnectUI.connected;
    this.syncAccountsFromTonConnect();

    return this.connected;
  }

  /** TON is a single network here, so there is no chain to switch. */
  public async ensureCorrectChain(): Promise<void> {
    return;
  }

  /**
   * The SDK keeps its own connection state. If it stayed connected after a disconnect in the app, the
   * next `openModal()` would throw `WalletAlreadyConnectedError`.
   */
  public async disconnect(): Promise<void> {
    this.connected = false;
    this.accounts = [];
    const tonConnectUI = this.tonConnectUI;
    if (tonConnectUI?.connected) {
      await tonConnectUI.disconnect();
    }
  }

  public override async executeSwap(params: SwapParams): Promise<SwapExecuteResult> {
    try {
      this.updateStatus(
        SwapStatus.PREPARING,
        this.getTranslation("SwapConfirmation.messages.requesting")
      );

      const callData = await fetchSwapCallData(params);
      const messages = this.toTonConnectMessages(callData);

      if (messages.length === 0) {
        return this.describeMissingMessages(callData);
      }

      this.updateStatus(
        SwapStatus.REQUESTED,
        this.getTranslation("SwapConfirmation.messages.signing")
      );
      await this.sendTonMessages(messages);

      // TON Connect returns no usable on-chain hash client-side, so the row is recorded without an externalId.
      if (callData.swapIntentId) await recordSwap(callData.swapIntentId);

      this.updateStatus(
        SwapStatus.SUCCESS,
        this.getTranslation("SwapConfirmation.status.submitted")
      );

      return { success: true, swapIntentId: callData.swapIntentId ?? null };
    } catch (error) {
      console.error("TON executeSwap failed", error);
      // The wallet rejects with "no enough funds" when there isn't a little TON to cover gas for a Jetton swap.
      const message = error instanceof Error ? error.message : String(error);
      const isInsufficientGas = /no enough funds|insufficient/i.test(message);
      this.updateStatus(
        SwapStatus.ERROR,
        this.getTranslation(
          isInsufficientGas
            ? "SwapConfirmation.messages.rejected.rejected"
            : "SwapConfirmation.status.error"
        )
      );

      return { success: false, uncaughtError: true };
    }
  }

  private toTonConnectMessages({ ton }: SwapCallData): TonConnectMessage[] {
    return (ton?.messages ?? []).map((message) => ({
      address: message.targetAddress,
      amount: message.sendAmountInNanoTon,
      payload: this.hexToBase64(message.payloadHex),
      stateInit: this.hexToBase64(message.jettonWalletStateInitHex),
    }));
  }

  private async sendTonMessages(messages: TonConnectMessage[]): Promise<void> {
    const tonConnectUI = this.requireTonConnectUI();
    await tonConnectUI.sendTransaction({
      validUntil: Math.floor(Date.now() / 1000) + TON_TX_VALID_FOR_SECONDS,
      messages,
    });
  }

  /** When there is nothing to sign, the backend sends a flag with the reason instead. */
  private describeMissingMessages(callData: SwapCallData): SwapExecuteResult {
    if (callData.tokenNotSupported) return { success: false, tokenNotSupported: true };
    if (callData.smallAmount) return { success: false, smallAmount: true };
    if (callData.maxImpactReached) return { success: false, maxImpactReached: true };
    if (callData.quoteEstimationError) return { success: false, quoteEstimationError: true };

    return { success: false, uncaughtError: true };
  }

  /** The backend sends hex, TON Connect expects base64. */
  private hexToBase64(hex?: string): string | undefined {
    if (!hex) return undefined;

    return Buffer.from(hex, "hex").toString("base64");
  }

  private syncAccountsFromTonConnect(): void {
    const address = this.tonConnectUI?.account?.address;
    this.accounts = address ? [address] : [];
  }

  private requireTonConnectUI(): TonConnectUI {
    if (!this.tonConnectUI) {
      throw new Error("TON Connect is not initialized");
    }

    return this.tonConnectUI;
  }

  protected getProvider(): Eip1193Provider {
    throw this.notSupported();
  }

  protected async signSolanaTransaction(): Promise<never> {
    throw this.notSupported();
  }

  protected async signSolanaVersionedTransaction(): Promise<never> {
    throw this.notSupported();
  }

  private notSupported(): Error {
    return new Error("TON wallets sign through TON Connect only");
  }
}

export default TonWalletService;
