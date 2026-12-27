import { useCallback, useEffect, useState } from "react";

import { useQuotePolling } from "@/hooks/useQuotePolling";
import { useSwapQuote } from "@/hooks/useSwapQuote";
import { stopQuoting } from "@/redux/features/swapQuoteSettingsSlice";
import { setAmount } from "@/redux/features/tradeAssetsSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { isValidNumber } from "@/utils/number-format";

interface UseLiveSwapQuoteParams {
  /** Holds quoting back while something else in the form still needs fixing. */
  isBlocked?: boolean;
  /** After several failed quotes in a row, waits for the user to change the amount. */
  stopAfterRepeatedFailures?: boolean;
}

/** Keeps the quote for the selected pair fresh, and offers a manual refresh once polling ends. */
export const useLiveSwapQuote = ({
  isBlocked = false,
  stopAfterRepeatedFailures = false,
}: UseLiveSwapQuoteParams = {}) => {
  const dispatch = useAppDispatch();
  const swapFrom = useAppSelector((state) => state.tradeAssets.swapFrom);
  const swapTo = useAppSelector((state) => state.tradeAssets.swapTo);
  const { maxSlippage, transactionDeadline, crossChainReceiverAddress } = useAppSelector(
    (state) => state.tradeSwapSettings
  );
  const { retries, intervalMS } = useAppSelector((state) => state.swapQuoteSettings);

  const [shouldPoll, setShouldPoll] = useState(false);
  const [showRefreshButton, setShowRefreshButton] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);

  const stop = useCallback(() => {
    setShouldPoll(false);
    setShowRefreshButton(false);
  }, []);

  const refresh = useCallback(() => {
    setShowRefreshButton(false);
    setRefreshCount((count) => count + 1);
  }, []);

  const makeQuote = useSwapQuote({ onStopPolling: stop });

  useQuotePolling({
    makeQuote,
    retries,
    intervalMS,
    shouldPoll: Boolean(
      shouldPoll &&
        swapFrom.contractAddress &&
        swapTo.contractAddress &&
        maxSlippage &&
        transactionDeadline &&
        isValidNumber(swapFrom.amount) &&
        !isBlocked &&
        retries > 0
    ),
    onPollingDone: () => setShowRefreshButton(true),
    restartToken: refreshCount,
    onConsecutiveFailuresLimit: () => {
      if (!stopAfterRepeatedFailures) return;

      dispatch(stopQuoting());
      stop();
    },
  });

  useEffect(() => {
    setShowRefreshButton(false);
    setShouldPoll(
      swapFrom.contractAddress !== null &&
        swapTo.contractAddress !== null &&
        isValidNumber(swapFrom.amount)
    );
  }, [
    swapFrom.contractAddress,
    swapTo.contractAddress,
    swapFrom.chainId,
    swapTo.chainId,
    swapFrom.amount,
    crossChainReceiverAddress,
    refreshCount,
  ]);

  useEffect(() => {
    if (!isValidNumber(swapFrom.amount)) {
      dispatch(setAmount({ tabName: "swapTo", amount: "" }));
    }
  }, [swapFrom.amount, dispatch]);

  return { showRefreshButton, refresh, stop };
};
