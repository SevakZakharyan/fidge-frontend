"use client";

import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

import UntrustedTokenModal from "@/app/[transactionType]/partials/_swap/UntrustedTokenModal";
import AssetsModal from "@/app/[transactionType]/partials/AssetsModal";
import { type AssetPayload, clearData, setAsset } from "@/redux/features/tradeAssetsSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { CHAINS_MAP_CG } from "@/shared";
import type Asset from "@/types/asset";
import { resolveAssetTrust } from "@/utils/asset-trust";
import {
  initialPickerChainLocalId,
  isDestChainDisabledForSource,
} from "@/utils/dest-chain-visibility";
import { toastError } from "@/utils/toast";
import { hasValidTokenDisplayMeta } from "@/utils/token-display-validation";

interface SwapAssetsModalProps {
  /** The side of the swap the token is picked for. */
  assetKey: AssetPayload["tabName"];
  closeModalEvent: () => void;
}

/** The token picker of the swap form. Keeps the two sides a pair that can be swapped. */
const SwapAssetsModal = ({ assetKey, closeModalEvent }: SwapAssetsModalProps) => {
  const t = useTranslations();
  const dispatch = useAppDispatch();
  const chains = useAppSelector((state) => state.chains.chains);
  const { swapFrom, swapTo } = useAppSelector((state) => state.tradeAssets);
  const [untrustedAsset, setUntrustedAsset] = useState<Asset | null>(null);

  const isDestination = assetKey === "swapTo";
  const otherAssetKey = isDestination ? "swapFrom" : "swapTo";
  const current = isDestination ? swapTo : swapFrom;
  const other = isDestination ? swapFrom : swapTo;

  const findChain = (chainId: number | null) =>
    Object.values(chains).find((chain) => chain.chainId === chainId);

  /** Only the destination is limited. Choosing a new source clears a destination that no longer fits. */
  const isChainDisabled = useCallback(
    (chainId?: number | null): boolean =>
      isDestination && isDestChainDisabledForSource(swapFrom.chainId, chainId),
    [isDestination, swapFrom.chainId]
  );

  const getDisabledReason = useCallback(
    ({ platform }: Asset): string | null =>
      isChainDisabled(CHAINS_MAP_CG[platform]) ? t("crossChainPairUnavailableShort") : null,
    [isChainDisabled, t]
  );

  /** The token of the other side was picked, so the current token moves over there. */
  const moveCurrentToOtherSide = () =>
    dispatch(
      current.contractAddress
        ? setAsset({ ...current, tabName: otherAssetKey, amount: "" })
        : clearData({ tabName: otherAssetKey })
    );

  const applySelection = (asset: Asset, isTrusted: boolean) => {
    const chain = chains[asset.platform];

    if (!hasValidTokenDisplayMeta(asset)) {
      toastError(t("tokenNotSupported"));

      return;
    }

    if (!chain) {
      toastError(t("select.another.chain"));

      return;
    }

    if (isChainDisabled(chain.chainId)) {
      toastError(t("crossChainPairUnavailable"));

      return;
    }

    dispatch(
      setAsset({
        tabName: assetKey,
        logoUrl: asset.logoSrc,
        symbol: asset.symbol,
        contractAddress: asset.contractAddress,
        chainId: chain.chainId,
        amount: "",
        isTrusted,
      })
    );

    if (other.contractAddress === asset.contractAddress && other.chainId === chain.chainId) {
      moveCurrentToOtherSide();
    } else if (!isDestination && isDestChainDisabledForSource(chain.chainId, swapTo.chainId)) {
      dispatch(clearData({ tabName: "swapTo" }));
    }

    closeModalEvent();
  };

  const selectAsset = (asset: Asset) => {
    if (resolveAssetTrust(asset)) applySelection(asset, true);
    else setUntrustedAsset(asset);
  };

  const confirmUntrustedAsset = () => {
    if (untrustedAsset) applySelection(untrustedAsset, false);
    setUntrustedAsset(null);
  };

  // A tap inside the warning counts as a tap outside the picker, which must not close them both.
  const closePicker = () => {
    if (!untrustedAsset) closeModalEvent();
  };

  return (
    <>
      <AssetsModal
        closeModalEvent={closePicker}
        selectAsset={selectAsset}
        selectedAsset={
          current.contractAddress
            ? { ...current, chainLogoUrl: findChain(current.chainId)?.logoUrl }
            : null
        }
        onClearSelection={() => dispatch(clearData({ tabName: assetKey }))}
        preferredChainId={other.chainId}
        isAssetDisabled={getDisabledReason}
        isChainDisabled={isChainDisabled}
        initialChainLocalId={initialPickerChainLocalId(
          assetKey,
          swapFrom.chainId,
          (chainId) => findChain(chainId)?.chainLocalId
        )}
      />

      {untrustedAsset && (
        <UntrustedTokenModal
          asset={untrustedAsset}
          sideLabel={
            isDestination
              ? `${t("Buy")} (${t("destinationToken")})`
              : `${t("Sell")} (${t("sourceToken")})`
          }
          onConfirm={confirmUntrustedAsset}
          onCancel={() => setUntrustedAsset(null)}
        />
      )}
    </>
  );
};

export default SwapAssetsModal;
