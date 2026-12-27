import { useEffect } from "react";

import { type AssetPayload, clearData, setAsset } from "@/redux/features/tradeAssetsSlice";
import {
  setCrossChainReceiverAddress,
  setNativeUnsupportedRoute,
} from "@/redux/features/tradeSwapSettingsSlice";
import { useAppDispatch } from "@/redux/hooks";
import type Asset from "@/types/asset";
import { resolveDeeplinkAsset } from "@/utils/resolve-deeplink-asset";
import { parseSwapDeeplink } from "@/utils/swap-deeplink";

const toSelection = (
  tabName: AssetPayload["tabName"],
  chainId: number,
  contractAddress: string,
  amount: string,
  asset: Asset | null
): AssetPayload => ({
  tabName,
  chainId,
  contractAddress,
  amount,
  logoUrl: asset?.logoSrc ?? null,
  symbol: asset?.symbol ?? null,
  isTrusted: asset?.isTrusted ?? null,
});

/** Opens the page with the pair from a `/swap?from=…&to=…` link, or with an empty form. */
export const useSwapPairFromDeeplink = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    // Not `useSearchParams()`: that would opt this statically generated page into client rendering.
    const deeplink = parseSwapDeeplink(new URLSearchParams(window.location.search));

    dispatch(setCrossChainReceiverAddress(""));
    dispatch(setNativeUnsupportedRoute(null));

    if (!deeplink) {
      dispatch(clearData({ tabName: "swapFrom" }));
      dispatch(clearData({ tabName: "swapTo" }));

      return;
    }

    let isCancelled = false;

    const selectPair = async () => {
      const [fromAsset, toAsset] = await Promise.all([
        resolveDeeplinkAsset(deeplink.fromChain, deeplink.from),
        resolveDeeplinkAsset(deeplink.toChain, deeplink.to),
      ]);

      if (isCancelled) return;

      const { fromChain, from, toChain, to, amount } = deeplink;
      dispatch(setAsset(toSelection("swapFrom", fromChain, from, amount, fromAsset)));
      dispatch(setAsset(toSelection("swapTo", toChain, to, "", toAsset)));
    };

    void selectPair();

    return () => {
      isCancelled = true;
    };
  }, [dispatch]);
};
