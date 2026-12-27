import { useTranslations } from "next-intl";

import useWalletStatus from "@/hooks/useWalletStatus";
import { setDefaultState, setLoading } from "@/redux/features/confirmedSwapSlice";
import { resetSwapQuoteDetails } from "@/redux/features/swapQuoteDetailsSlice";
import { stopQuoting } from "@/redux/features/swapQuoteSettingsSlice";
import { addTrackedSwap } from "@/redux/features/swapTrackerSlice";
import { setNativeUnsupportedRoute } from "@/redux/features/tradeSwapSettingsSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import type BaseWalletService from "@/services/wallets/BaseWalletService";
import { createWalletService } from "@/services/wallets/WalletServiceFactory";
import { isEvmSolanaCrossChainSwap, SOLANA_CHAIN_ID, TON_CHAIN_ID } from "@/shared";
import type { SwapFailureFlags } from "@/types/swap";
import { toastError, toastInfo } from "@/utils/toast";
import {
  isWalletCompatibleWithSourceChain,
  walletAddressForSwapFrom,
} from "@/utils/wallet-address-for-swap";

const FAILURE_MESSAGES: Partial<Record<keyof SwapFailureFlags, string>> = {
  smallAmount: "SwapConfirmation.messages.rejected.smallAmount",
  tokenNotSupported: "tokenNotSupported",
  quoteEstimationError: "quoteEstimationError",
  maxImpactReached: "TransactionDetails.maxImpact.warning",
  slippageExceeded: "SwapConfirmation.messages.slippageExceeded",
  expired: "SwapConfirmation.messages.expired",
  insufficientFunds: "SwapConfirmation.messages.insufficientFunds",
  routeTemporarilyUnavailable: "evmSolanaCrossChainDisabled",
};

const findFailureMessage = (failure: SwapFailureFlags): string | undefined => {
  const reasons = Object.keys(FAILURE_MESSAGES) as (keyof SwapFailureFlags)[];
  const reason = reasons.find((flag) => failure[flag]);

  return reason && FAILURE_MESSAGES[reason];
};

/** Executes the reviewed swap. `onFinished` runs once it has been submitted or has failed. */
export const useConfirmSwap = (onFinished: () => void) => {
  const t = useTranslations();
  const dispatch = useAppDispatch();
  const { handleStatusUpdate } = useWalletStatus();
  const { swapFrom, swapTo } = useAppSelector((state) => state.tradeAssets);
  const settings = useAppSelector((state) => state.tradeSwapSettings);
  const wallet = useAppSelector((state) => state.wallet);

  const fromChainId = Number(swapFrom.chainId);
  const toChainId = Number(swapTo.chainId);

  /** Returns why the connected wallet cannot sign this swap, or `null` when it can. */
  const findSignerProblem = async (walletService: BaseWalletService): Promise<string | null> => {
    if (!isWalletCompatibleWithSourceChain(wallet, fromChainId)) {
      return fromChainId === TON_CHAIN_ID
        ? "ReviewSwap.tonWalletRequired"
        : "ReviewSwap.nonTonWalletRequired";
    }

    if (fromChainId !== SOLANA_CHAIN_ID) return null;
    if (!walletAddressForSwapFrom(wallet, fromChainId)) return "ReviewSwap.solanaSignerRequired";

    return (await walletService.ensureSolanaSigningReady())
      ? null
      : "SendTab.metamaskSolanaNotSupported";
  };

  const trackSwap = (swapIntentId: string, externalId: string | null | undefined) =>
    dispatch(
      addTrackedSwap({
        swapIntentId,
        externalId: externalId ?? undefined,
        kind: fromChainId === toChainId ? "same-chain" : "cross-chain",
        fromChainId,
        toChainId,
        fromSymbol: swapFrom.symbol ?? "",
        fromLogo: swapFrom.logoUrl ?? "",
        fromAmount: swapFrom.amount,
        toSymbol: swapTo.symbol ?? "",
        toLogo: swapTo.logoUrl ?? "",
        toAmount: swapTo.amount,
        submittedAt: Date.now(),
      })
    );

  const handleFailure = (failure: SwapFailureFlags) => {
    const message = findFailureMessage(failure);

    if (message) {
      toastError(t(message));
      dispatch(stopQuoting());
    }

    // The swap tab reacts to this by offering the wrapped token instead.
    if (failure.nativeCrossChainUnsupported) {
      dispatch(setNativeUnsupportedRoute(`${fromChainId}:${toChainId}`));
      dispatch(resetSwapQuoteDetails());
      dispatch(stopQuoting());
      toastInfo(t("SwapConfirmation.messages.crossChain.nativeUnsupported"));
    }
  };

  return async () => {
    const signerAddress = walletAddressForSwapFrom(wallet, fromChainId);

    if (!wallet.walletAddress) {
      toastError(t("ReviewSwap.reconnect"));

      return;
    }

    dispatch(setLoading());
    dispatch(stopQuoting());

    const walletService = createWalletService(wallet.provider);
    walletService.setTranslations(t);
    walletService.setStatusCallback(handleStatusUpdate);

    const signerProblem = await findSignerProblem(walletService);

    if (signerProblem || !signerAddress) {
      toastError(t(signerProblem ?? "ReviewSwap.reconnect"));
      dispatch(setDefaultState());

      return;
    }

    const result = await walletService.executeSwap({
      swapFromContractAddress: swapFrom.contractAddress as string,
      swapToContractAddress: swapTo.contractAddress as string,
      swapFromAmount: swapFrom.amount,
      swapToAmount: swapTo.amount,
      fromChainId,
      toChainId,
      maxSlippage: Number(settings.maxSlippage),
      autoMaxSlippage: settings.autoMaxSlippage,
      walletAddress: signerAddress,
      transactionDeadline: Number(settings.transactionDeadline),
      ...(isEvmSolanaCrossChainSwap(fromChainId, toChainId) && {
        receiverAddress: settings.crossChainReceiverAddress.trim(),
      }),
    });

    if (!result.success) handleFailure(result);
    // The status pill follows the swap from here, so the user does not have to wait in the dialog.
    else if (result.swapIntentId) trackSwap(result.swapIntentId, result.externalId);

    onFinished();
  };
};
