import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import useFavoriteAssets, { favoriteAssetKey } from "@/hooks/useFavoriteAssets";
import { useAppSelector } from "@/redux/hooks";
import { ASSETS_PAGE_SIZE, fetchCuratedAssets, searchAssets } from "@/services/api/assets";
import { CHAINS_MAP_CG } from "@/shared";
import type Asset from "@/types/asset";
import { assetDedupeKey, buildModalAssetList } from "@/utils/modal-wallet-asset-list";

const MIN_SEARCH_LENGTH = 2;

interface LoadedAssets {
  assets: Asset[];
  /** How many results to skip when loading the next page. */
  nextOffset: number;
  hasMore: boolean;
}

const NO_ASSETS: LoadedAssets = { assets: [], nextOffset: 0, hasMore: false };

const searchPage = (query: string, chainLocalId: string, skip: number): Promise<Asset[]> =>
  searchAssets({
    nameOrContract: query,
    platform: CHAINS_MAP_CG[chainLocalId] ? chainLocalId : undefined,
    skip,
  });

const loadFirstPage = async (query: string, chainLocalId: string): Promise<LoadedAssets> => {
  if (!query) {
    return { ...NO_ASSETS, assets: await fetchCuratedAssets(chainLocalId) };
  }

  const assets = await searchPage(query, chainLocalId, 0);

  return { assets, nextOffset: ASSETS_PAGE_SIZE, hasMore: assets.length >= ASSETS_PAGE_SIZE };
};

const appendPage = ({ assets, nextOffset }: LoadedAssets, page: Asset[]): LoadedAssets => {
  const assetKey = ({ platform, contractAddress }: Asset) =>
    assetDedupeKey(platform, contractAddress);
  const loadedKeys = new Set(assets.map(assetKey));
  const newAssets = page.filter((asset) => !loadedKeys.has(assetKey(asset)));

  return {
    assets: [...assets, ...newAssets],
    nextOffset: nextOffset + ASSETS_PAGE_SIZE,
    // A page of known tokens means the end was reached, even when the page is full.
    hasMore: newAssets.length > 0 && page.length >= ASSETS_PAGE_SIZE,
  };
};

/** The token picker's list: curated tokens or search results, merged with the user's own tokens. */
const useAssetsModal = (chainLocalId: string, preferredChainId?: number | null) => {
  const walletAssets = useAppSelector((state) => state.wallet.walletAssets);
  const { favoriteAssets, toggleFavorite } = useFavoriteAssets();
  const [searchValue, setSearchValue] = useState("");
  const [loaded, setLoaded] = useState(NO_ASSETS);
  const [isLoadingFirstPage, setIsLoadingFirstPage] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  /** Makes a repeated search instant while the picker is open. */
  const cache = useRef(new Map<string, LoadedAssets>());
  /** Unlike the state, this already blocks a second call within the same render. */
  const isRequestingMore = useRef(false);

  const trimmedSearch = searchValue.trim();
  const query = trimmedSearch.length >= MIN_SEARCH_LENGTH ? trimmedSearch : "";
  const cacheKey = `${chainLocalId}|${query.toLowerCase()}`;

  useEffect(() => {
    const cached = cache.current.get(cacheKey);

    if (cached) {
      setLoaded(cached);
      setIsLoadingFirstPage(false);

      return;
    }

    let isCurrent = true;
    setLoaded(NO_ASSETS);
    setIsLoadingFirstPage(true);

    loadFirstPage(query, chainLocalId)
      .then((firstPage) => {
        cache.current.set(cacheKey, firstPage);
        if (isCurrent) setLoaded(firstPage);
      })
      .catch((error) => console.error("Failed to load tokens", error))
      .finally(() => {
        if (isCurrent) setIsLoadingFirstPage(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [cacheKey, chainLocalId, query]);

  const loadMoreAssets = useCallback(async () => {
    if (isRequestingMore.current || !loaded.hasMore) return;

    /** Drops the page if the user has moved on to another list in the meantime. */
    const replaceLoaded = (updated: LoadedAssets) =>
      setLoaded((current) => (current === loaded ? updated : current));

    isRequestingMore.current = true;
    setIsLoadingMore(true);

    try {
      const updated = appendPage(loaded, await searchPage(query, chainLocalId, loaded.nextOffset));

      cache.current.set(cacheKey, updated);
      replaceLoaded(updated);
    } catch (error) {
      console.error("Failed to load more tokens", error);
      replaceLoaded({ ...loaded, hasMore: false });
    } finally {
      isRequestingMore.current = false;
      setIsLoadingMore(false);
    }
  }, [cacheKey, chainLocalId, loaded, query]);

  const modalAssets = useMemo(() => {
    const favoriteKeys = new Set(favoriteAssets.map(favoriteAssetKey));

    return buildModalAssetList(
      loaded.assets,
      walletAssets,
      chainLocalId,
      query,
      preferredChainId
    ).map((asset) =>
      favoriteKeys.has(favoriteAssetKey(asset)) ? { ...asset, starredByUser: true } : asset
    );
  }, [chainLocalId, favoriteAssets, loaded.assets, preferredChainId, query, walletAssets]);

  return {
    modalAssets,
    favoriteAssets,
    searchValue,
    isLoading: isLoadingFirstPage || isLoadingMore,
    hasMore: loaded.hasMore,
    toggleFavorite,
    searchAssets: setSearchValue,
    loadMoreAssets,
  };
};

export default useAssetsModal;
