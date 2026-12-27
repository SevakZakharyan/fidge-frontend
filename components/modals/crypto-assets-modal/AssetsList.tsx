import { useEffect, useRef } from "react";

import AssetItem from "@/components/modals/crypto-assets-modal/AssetItem";
import NotFoundAssets from "@/components/modals/crypto-assets-modal/NotFoundAssets";
import { useAppSelector } from "@/redux/hooks";
import { ALL_NETWORKS_LOCAL_ID } from "@/shared";
import type Asset from "@/types/asset";
import { findWalletTokenForAsset } from "@/utils/wallet-token-for-trade";

const SKELETON_ROWS = 3;

const AssetItemSkeleton = () => (
  <li className="cm-asset-li animate-pulse">
    <div className="flex gap-2 items-center">
      <div className="rounded-full bg-gray-200 dark:bg-gray-700 w-10 h-10" />
      <div className="flex flex-col gap-1 w-full">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32" />
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24" />
      </div>
    </div>
    <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full" />
  </li>
);

interface AssetsListProps {
  assets: Asset[];
  isLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onSelect: (asset: Asset) => void;
  onToggleFavorite: (asset: Asset) => void;
  selectedAsset: { contractAddress: string | null; chainId?: number | null } | null;
  /** The network filter of the picker. */
  chainLocalId: string;
  searchValue: string;
  /** Returns why a token cannot be selected, or `null` when it can. */
  getDisabledReason?: (asset: Asset) => string | null;
}

/** The token list. Loads the next page when the user scrolls near its end. */
const AssetsList = ({
  assets,
  isLoading,
  hasMore,
  onLoadMore,
  onSelect,
  onToggleFavorite,
  selectedAsset,
  chainLocalId,
  searchValue,
  getDisabledReason,
}: AssetsListProps) => {
  const chains = useAppSelector((state) => state.chains.chains);
  const walletAssets = useAppSelector((state) => state.wallet.walletAssets);
  const listRef = useRef<HTMLUListElement>(null);
  const listEndRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [searchValue, chainLocalId]);

  useEffect(() => {
    if (!hasMore || !listEndRef.current) return;

    const observer = new IntersectionObserver(
      ([listEnd]) => {
        if (listEnd.isIntersecting) onLoadMore();
      },
      { root: listRef.current, rootMargin: "0px 0px 150px 0px", threshold: 0.1 }
    );
    observer.observe(listEndRef.current);

    return () => observer.disconnect();
  }, [hasMore, onLoadMore]);

  const isSelected = ({ platform, contractAddress }: Asset): boolean =>
    selectedAsset?.contractAddress === contractAddress &&
    selectedAsset.chainId === chains[platform]?.chainId;

  return (
    <ul className="cm-assets-ul" role="listbox" ref={listRef}>
      {assets.map((asset) => (
        <AssetItem
          key={`${asset.assetLocalId}-${asset.platform}-${asset.contractAddress}`}
          asset={asset}
          walletToken={findWalletTokenForAsset(walletAssets, asset)}
          chainLogoUrl={
            chainLocalId === ALL_NETWORKS_LOCAL_ID && asset.contractAddress !== "native"
              ? chains[asset.platform]?.logoUrl
              : undefined
          }
          isSelected={isSelected(asset)}
          disabledReason={getDisabledReason?.(asset) ?? null}
          onSelect={onSelect}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
      {isLoading &&
        Array.from({ length: SKELETON_ROWS }, (_, index) => <AssetItemSkeleton key={index} />)}
      {!isLoading && assets.length === 0 && <NotFoundAssets />}
      <li ref={listEndRef} className="h-4 w-full" aria-hidden />
    </ul>
  );
};

export default AssetsList;
