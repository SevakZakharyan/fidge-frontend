import { useCallback } from "react";
import { useTranslations } from "next-intl";

import { useAppDispatch, useAppStore } from "@/redux/hooks";
import { isEvmSolanaCrossChainSwap, isUnsupportedTonCrossChain } from "@/shared";
import { clearData, setAmount } from "@/redux/features/tradeAssetsSlice";
import {
  setCrossChainReceiverAddress,
  setMaxSlippage,
} from "@/redux/features/tradeSwapSettingsSlice";
import {
  resetSwapQuoteDetails,
  setMaxImpactReached,
  setTradeDetails,
} from "@/redux/features/swapQuoteDetailsSlice";
import { isValidNumber } from "@/utils/number-format";
import { toastError } from "@/utils/toast";
import { fetchSwapQuote, SwapQuoteRequest } from "@/services/api/swapQuote";
import { walletAddressForSwapFrom } from "@/utils/wallet-address-for-swap";

/** Reasons the backend can give for refusing a quote, with the message each one shows. */
const QUOTE_ERROR_MESSAGES = {
  smallAmount: "SwapConfirmation.messages.rejected.smallAmount",
  crossChainNativeNotAllowed: "crossChainNativeNotAllowed",
  tokenNotSupported: "tokenNotSupported",
  quoteEstimationError: "quoteEstimationError",
  classicSwapNotSupportedOnSolana: "classicSwapNotSupportedOnSolana",
  routeTemporarilyUnavailable: "evmSolanaCrossChainDisabled",
};

type QuoteErrorReason = keyof typeof QUOTE_ERROR_MESSAGES;

const REASONS = Object.keys(QUOTE_ERROR_MESSAGES) as QuoteErrorReason[];

const REASON_BY_CODE: Record<string, QuoteErrorReason> = {
  TOKEN_NOT_SUPPORTED: "tokenNotSupported",
  QUOTE_ESTIMATION_ERROR: "quoteEstimationError",
};

const findQuoteErrorReason = (error: unknown): QuoteErrorReason | undefined => {
  const body = Object(error);

  return REASONS.find((reason) => body[reason]) ?? REASON_BY_CODE[body.code];
};

interface UseSwapQuoteParams {
  /** Called when asking again would fail the same way. */
  onStopPolling: () => void;
}

/**
 * Fetches a quote for the current selection and applies it to the store. Resolves to whether a quote
 * was applied. Works without a connected wallet, so visitors see prices before they connect.
 */
export function useSwapQuote({ onStopPolling }: UseSwapQuoteParams) {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const t = useTranslations();

  return useCallback(async (): Promise<boolean> => {
    const state = store.getState();
    const swapFrom = state.tradeAssets.swapFrom;
    const swapTo = state.tradeAssets.swapTo;
    const { maxSlippage, autoMaxSlippage, transactionDeadline, crossChainReceiverAddress } =
      state.tradeSwapSettings;
    const wallet = state.wallet;

    try {
      const fromChainId = Number(swapFrom.chainId);
      const toChainId = Number(swapTo.chainId);

      if (isUnsupportedTonCrossChain(fromChainId, toChainId)) {
        toastError(t("tonSameChainOnly"));
        onStopPolling();

        return false;
      }

      const receiverAddress = crossChainReceiverAddress.trim();
      const signerAddress = walletAddressForSwapFrom(wallet, fromChainId);

      const payload: SwapQuoteRequest = {
        swapToContractAddress: swapTo.contractAddress!,
        swapFromContractAddress: swapFrom.contractAddress!,
        swapFromAmount: swapFrom.amount!,
        swapToAmount: swapTo.amount!,
        fromChainId,
        toChainId,
        maxSlippage: Number(maxSlippage),
        autoMaxSlippage,
        transactionDeadline: Number(transactionDeadline),
        ...(signerAddress && { walletAddress: signerAddress }),
        ...(isEvmSolanaCrossChainSwap(fromChainId, toChainId) &&
          receiverAddress && { receiverAddress }),
      };

      const quote = await fetchSwapQuote(payload);

      if (!quote) return false;

      // The user may have changed the selection while the request was on its way. Applying the quote
      // then would fill a field they just cleared.
      const live = store.getState().tradeAssets;
      const isStale =
        !isValidNumber(live.swapFrom.amount) ||
        live.swapFrom.amount !== swapFrom.amount ||
        live.swapFrom.contractAddress !== swapFrom.contractAddress ||
        live.swapFrom.chainId !== swapFrom.chainId ||
        live.swapTo.contractAddress !== swapTo.contractAddress ||
        live.swapTo.chainId !== swapTo.chainId;

      if (isStale) return false;

      dispatch(setMaxSlippage(quote.maxSlippagePercent.toFixed(1)));
      dispatch(setAmount({ tabName: "swapTo", amount: quote.destAmount }));
      const isCrossChain = fromChainId !== toChainId;
      dispatch(
        setTradeDetails({
          feePercent: quote.feePercent,
          feeAmount: quote.fee,
          maxSlippagePercent: quote.maxSlippagePercent,
          autoMaxSlippage: true,
          receivingAtLeast: quote.minimumReceive,
          gasCostInNativeToken: isCrossChain ? "0" : quote.gasCostInNativeToken,
          networkCost: isCrossChain ? "0.00" : quote.networkCostUsd,
          refundableNetworkCostInNativeToken: isCrossChain
            ? undefined
            : quote.refundableNetworkCostInNativeToken,
          maxImpactReached: false,
        })
      );

      return true;
    } catch (error) {
      if (Object(error).maxImpactReached) {
        dispatch(setMaxImpactReached({ maxImpactReached: true }));
        onStopPolling();

        return false;
      }

      const reason = findQuoteErrorReason(error);

      if (!reason) {
        toastError(t("wentWrong"));

        return false;
      }

      onStopPolling();
      toastError(t(QUOTE_ERROR_MESSAGES[reason]));

      if (reason === "tokenNotSupported") {
        dispatch(clearData({ tabName: "swapFrom" }));
        dispatch(clearData({ tabName: "swapTo" }));
        dispatch(setCrossChainReceiverAddress(""));
        dispatch(resetSwapQuoteDetails());
      }

      return false;
    }
  }, [dispatch, store, t, onStopPolling]);
}
