import type Asset from "@/types/asset";

/** Number of tokens in a full page of search results. */
export const ASSETS_PAGE_SIZE = 50;

const fetchAssets = async (path: string, params: Record<string, string>): Promise<Asset[]> => {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL}${path}?${new URLSearchParams(params)}`
  );

  if (!response.ok) {
    throw new Error(`Failed to load tokens (${response.status})`);
  }

  const assets: unknown = await response.json();

  if (!Array.isArray(assets)) {
    throw new Error("Failed to load tokens (unexpected response)");
  }

  return assets;
};

/** The curated tokens the picker shows before the user searches. */
export const fetchCuratedAssets = (chainLocalId: string): Promise<Asset[]> =>
  fetchAssets("/assets/favorites", { networkLocalId: chainLocalId });

interface AssetSearch {
  nameOrContract: string;
  /** Leave out to search on every chain. */
  platform?: string;
  /** Number of results to skip, for the pages after the first. */
  skip?: number;
}

export const searchAssets = ({ nameOrContract, platform, skip }: AssetSearch): Promise<Asset[]> =>
  fetchAssets("/assets/find-assets", {
    ...(platform && { platform }),
    nameOrContract,
    ...(skip && { skip: String(skip) }),
  });

/**
 * Finds one token by its contract, or returns `null` when it cannot be resolved.
 *
 * The platform is compared as well, because a search can return rows of other chains and some
 * contracts share one address on several chains (for example wrapped ETH on the OP-stack chains).
 */
export const findAssetByContract = async (
  platform: string,
  contractAddress: string
): Promise<Asset | null> => {
  const targetAddress = contractAddress.trim().toLowerCase();
  const targetPlatform = platform.trim().toLowerCase();

  try {
    const assets = await searchAssets({ nameOrContract: contractAddress, platform });

    return (
      assets.find(
        (asset) =>
          asset.contractAddress?.toLowerCase() === targetAddress &&
          asset.platform?.toLowerCase() === targetPlatform
      ) ?? null
    );
  } catch {
    return null;
  }
};
