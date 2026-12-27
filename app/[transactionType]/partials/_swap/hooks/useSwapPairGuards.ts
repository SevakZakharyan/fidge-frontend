import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { toast } from "react-toastify";

import { resetSwapQuoteDetails } from "@/redux/features/swapQuoteDetailsSlice";
import { clearData } from "@/redux/features/tradeAssetsSlice";
import { setChain } from "@/redux/features/tradeChainSlice";
import {
  setCrossChainReceiverAddress,
  setNativeUnsupportedRoute,
} from "@/redux/features/tradeSwapSettingsSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  isEvmSolanaCrossChainSwap,
  isUnsupportedTonCrossChain,
  TON_CHAIN_ID,
  UNSUPPORTED_CROSS_SWAP_CHAINS_IDS_CG,
} from "@/shared";

interface UseSwapPairGuardsParams {
  routeKey: string | null;
  /** Called when a token is removed from the pair, so the caller can stop quoting it. */
  onTokenRemoved: () => void;
}

/** Keeps the selected pair, and the settings that depend on it, within what can be swapped. */
export const useSwapPairGuards = ({ routeKey, onTokenRemoved }: UseSwapPairGuardsParams) => {
  const dispatch = useAppDispatch();
  const t = useTranslations();
  const { contractAddress: sellContract, chainId: sellChainId } = useAppSelector(
    (state) => state.tradeAssets.swapFrom
  );
  const { contractAddress: buyContract, chainId: buyChainId } = useAppSelector(
    (state) => state.tradeAssets.swapTo
  );
  const nativeUnsupportedRoute = useAppSelector(
    (state) => state.tradeSwapSettings.nativeUnsupportedRoute
  );

  useEffect(
    function clearUnneededReceiverAddress() {
      if (!isEvmSolanaCrossChainSwap(sellChainId, buyChainId)) {
        dispatch(setCrossChainReceiverAddress(""));
      }
    },
    [sellChainId, buyChainId, dispatch]
  );

  useEffect(
    function forgetFlagOfAnotherRoute() {
      if (nativeUnsupportedRoute && nativeUnsupportedRoute !== routeKey) {
        dispatch(setNativeUnsupportedRoute(null));
      }
    },
    [nativeUnsupportedRoute, routeKey, dispatch]
  );

  useEffect(
    function showSameChainOnlyNetworkInHeader() {
      if (sellChainId && buyChainId && sellChainId !== buyChainId) return;

      const chainId = buyChainId ?? sellChainId;
      const sameChainOnlyNetwork = Object.entries(UNSUPPORTED_CROSS_SWAP_CHAINS_IDS_CG).find(
        ([, unsupportedChainId]) => unsupportedChainId === chainId
      );

      if (sameChainOnlyNetwork) {
        dispatch(setChain({ chainLocalId: sameChainOnlyNetwork[0] }));
      }
    },
    [sellChainId, buyChainId, dispatch]
  );

  useEffect(
    function removeTonFromCrossChainPair() {
      if (!isUnsupportedTonCrossChain(sellChainId, buyChainId)) return;

      dispatch(clearData({ tabName: sellChainId === TON_CHAIN_ID ? "swapFrom" : "swapTo" }));
      dispatch(resetSwapQuoteDetails());
      onTokenRemoved();

      toast.info(t("tonCrossChainRemovedToast"), {
        toastId: "swap-ton-cross-chain-block",
        autoClose: 9000,
      });
    },
    [sellChainId, buyChainId, onTokenRemoved, dispatch, t]
  );

  useEffect(
    function removeIdenticalToken() {
      if (!sellContract || sellChainId === null) return;
      if (sellContract !== buyContract || sellChainId !== buyChainId) return;

      dispatch(clearData({ tabName: "swapTo" }));
      dispatch(resetSwapQuoteDetails());
    },
    [sellContract, sellChainId, buyContract, buyChainId, dispatch]
  );
};
