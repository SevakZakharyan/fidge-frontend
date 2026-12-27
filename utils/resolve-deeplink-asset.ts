import type Asset from "@/types/asset";
import { coingeckoPlatformForChainId } from "@/shared";
import { findAssetByContract } from "@/services/api/assets";

/**
 * Looks up the logo, symbol and trust of a token from a swap link. Returns `null` when the chain or
 * the token is not in the catalog.
 */
export async function resolveDeeplinkAsset(
  chainId: number,
  contractAddress: string
): Promise<Asset | null> {
  const platform = coingeckoPlatformForChainId(chainId);

  if (!platform) {
    return null;
  }

  return findAssetByContract(platform, contractAddress);
}
