import { useCallback, useState } from "react";

import type Asset from "@/types/asset";

const STORAGE_KEY = "favoriteAssets";

export const favoriteAssetKey = ({ assetLocalId, contractAddress, platform }: Asset): string =>
  `${assetLocalId}${contractAddress}${platform}`;

const readFavorites = (): Asset[] => {
  try {
    const favorites: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");

    return Array.isArray(favorites) ? favorites : [];
  } catch {
    return [];
  }
};

/** The tokens the user starred. They are kept in the browser. */
const useFavoriteAssets = () => {
  const [favoriteAssets, setFavoriteAssets] = useState(readFavorites);

  const toggleFavorite = useCallback(
    (asset: Asset) => {
      const key = favoriteAssetKey(asset);
      const otherFavorites = favoriteAssets.filter(
        (favorite) => favoriteAssetKey(favorite) !== key
      );
      const isFavorite = otherFavorites.length < favoriteAssets.length;
      const updatedFavorites = isFavorite
        ? otherFavorites
        : [{ ...asset, starredByUser: true }, ...otherFavorites];

      setFavoriteAssets(updatedFavorites);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedFavorites));
    },
    [favoriteAssets]
  );

  return { favoriteAssets, toggleFavorite };
};

export default useFavoriteAssets;
