import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import { resetSwapQuoteDetails } from "@/redux/features/swapQuoteDetailsSlice";
import { type AssetPayload, clearData, setAsset } from "@/redux/features/tradeAssetsSlice";
import { useAppDispatch, useAppSelector, useAppStore } from "@/redux/hooks";
import { findAssetByContract } from "@/services/api/assets";
import { autoWrapKey, decideNativeCrossChainAutoWrap } from "@/utils/native-crosschain-autowrap";

interface AutoWrapNotice {
  wrappedSymbol: string;
  wrappedContract: string;
  previousNative: Omit<AssetPayload, "tabName" | "amount">;
}

interface UseNativeAutoWrapParams {
  isNativeSellUnsupported: boolean;
  /** Called when the token being sold is cleared, so the caller can stop quoting it. */
  onSellTokenCleared: () => void;
}

/**
 * Some cross-chain routes cannot take a chain's native token. This swaps the selection for the
 * wrapped version (ETH → WETH) and offers an undo, or clears it when there is no wrapped version.
 */
export const useNativeAutoWrap = ({
  isNativeSellUnsupported,
  onSellTokenCleared,
}: UseNativeAutoWrapParams) => {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const t = useTranslations();
  const { contractAddress: sellContract, chainId: sellChainId } = useAppSelector(
    (state) => state.tradeAssets.swapFrom
  );
  const buyChainId = useAppSelector((state) => state.tradeAssets.swapTo.chainId);

  const [notice, setNotice] = useState<AutoWrapNotice | null>(null);
  /** The native token the user restored with "Undo", which must not be replaced again. */
  const keptNativeRef = useRef<string | null>(null);

  useEffect(() => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: sellChainId,
      toChainId: buyChainId,
      fromContractAddress: sellContract,
      suppressedKey: keptNativeRef.current,
      nativeCrossChainUnsupported: isNativeSellUnsupported,
    });

    if (decision.kind === "ignore" || decision.kind === "allow") return;

    const clearSellToken = () => {
      dispatch(clearData({ tabName: "swapFrom" }));
      dispatch(resetSwapQuoteDetails());
      onSellTokenCleared();
      setNotice(null);

      toast.info(t("crossChainNativeSrcToast"), {
        toastId: "swap-native-cross-chain-block",
        autoClose: 9000,
      });
    };

    if (decision.kind === "block") {
      clearSellToken();

      return;
    }

    let isCancelled = false;

    const replaceWithWrapped = async () => {
      const { platform, wrapped } = decision;
      const wrappedAsset = await findAssetByContract(platform, wrapped.contractAddress);

      if (isCancelled) return;

      if (!wrappedAsset) {
        clearSellToken();

        return;
      }

      const { logoUrl, symbol, contractAddress, chainId, isTrusted, amount } =
        store.getState().tradeAssets.swapFrom;
      const wrappedSymbol = wrappedAsset.symbol ?? wrapped.symbol;

      dispatch(
        setAsset({
          tabName: "swapFrom",
          logoUrl: wrappedAsset.logoSrc ?? null,
          symbol: wrappedSymbol,
          contractAddress: wrappedAsset.contractAddress,
          chainId,
          amount,
          isTrusted: true,
        })
      );
      keptNativeRef.current = null;
      setNotice({
        wrappedSymbol,
        wrappedContract: wrappedAsset.contractAddress,
        previousNative: { logoUrl, symbol, contractAddress, chainId, isTrusted },
      });
    };

    void replaceWithWrapped();

    return () => {
      isCancelled = true;
    };
  }, [
    sellChainId,
    sellContract,
    buyChainId,
    isNativeSellUnsupported,
    onSellTokenCleared,
    dispatch,
    store,
    t,
  ]);

  const undo = () => {
    if (!notice) return;

    const { previousNative } = notice;
    keptNativeRef.current = autoWrapKey(previousNative.chainId, previousNative.contractAddress);
    dispatch(
      setAsset({
        ...previousNative,
        tabName: "swapFrom",
        amount: store.getState().tradeAssets.swapFrom.amount,
      })
    );
    setNotice(null);
  };

  const isWrappedTokenStillSelected =
    sellContract?.toLowerCase() === notice?.wrappedContract.toLowerCase() &&
    sellChainId !== null &&
    buyChainId !== null &&
    sellChainId !== buyChainId;

  return {
    wrappedSymbol: notice && isWrappedTokenStillSelected ? notice.wrappedSymbol : null,
    undo,
    dismiss: () => setNotice(null),
  };
};
