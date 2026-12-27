import type { WalletToken } from "@/redux/features/walletSlice";
import Asset from "@/types/asset";
import { hasValidTokenDisplayMeta } from "@/utils/token-display-validation";
import {
  CHAINS_MAP_CG,
  COINGECKO_ASSET_PLATFORM_BY_FIDGE_CHAIN,
  FidgeChainSlug,
  NATIVE_CONTRACT_ADDRESS_SENTINEL_SET,
} from "@/shared";

/** Shorter searches show the unfiltered list. */
const MIN_SEARCH_LENGTH = 2;

function normalizeAssetPlatformKey(platform: string): string {
  const key = platform.toLowerCase().trim();
  const mapped = COINGECKO_ASSET_PLATFORM_BY_FIDGE_CHAIN[key as FidgeChainSlug];

  return mapped ?? key;
}

export function normalizeContractForKey(contractAddress: string | null | undefined): string {
  const raw = String(contractAddress ?? "")
    .trim()
    .toLowerCase();

  if (NATIVE_CONTRACT_ADDRESS_SENTINEL_SET.has(raw)) {
    return "native";
  }

  return raw;
}

export function assetDedupeKey(platform: string, contractAddress: string): string {
  return `${normalizeAssetPlatformKey(platform)}-${normalizeContractForKey(contractAddress)}`;
}

export function filterWalletTokensByTradeChain(
  walletTokens: WalletToken[] | undefined,
  chainLocalId: string
): WalletToken[] {
  if (!walletTokens?.length) {
    return [];
  }

  if (chainLocalId === "all-networks") {
    return [...walletTokens];
  }

  return walletTokens.filter((token) => token.chainLocalId === chainLocalId);
}

function walletTokenContract(token: WalletToken): string {
  return token.nativeToken || token.tokenAddress == null ? "native" : token.tokenAddress;
}

export function walletTokenToAsset(token: WalletToken): Asset {
  const contractAddress = walletTokenContract(token);
  const id = `wallet-${assetDedupeKey(token.chainLocalId, contractAddress)}`;

  // Older responses have no catalog verdict, so fall back to the EVM-only checks.
  const isTrusted = token.catalogTrust
    ? token.catalogTrust === "trusted"
    : token.verifiedContract === true && token.possibleSpam === false;

  return {
    id,
    assetLocalId: id,
    name: token.name,
    logoSrc: token.logo || token.thumbnail || "",
    symbol: token.symbol,
    platform: normalizeAssetPlatformKey(token.chainLocalId),
    contractAddress,
    decimals: token.decimals,
    isTrusted,
    isBlocked: token.catalogTrust === "blocked",
    possibleSpam: token.possibleSpam,
    verifiedContract: token.verifiedContract,
  };
}

function assetKeyFromModalAsset(asset: Asset): string {
  return assetDedupeKey(asset.platform, asset.contractAddress);
}

function isWalletSyntheticAsset(asset: Asset): boolean {
  return (
    (typeof asset.id === "string" && asset.id.startsWith("wallet-")) ||
    (typeof asset.assetLocalId === "string" && asset.assetLocalId.startsWith("wallet-"))
  );
}

function preferCatalogAsset(existing: Asset, incoming: Asset): Asset {
  const onlyIncomingIsFromCatalog =
    isWalletSyntheticAsset(existing) && !isWalletSyntheticAsset(incoming);

  return onlyIncomingIsFromCatalog ? incoming : existing;
}

function dedupeModalAssetsPreservingOrder(assets: Asset[]): Asset[] {
  const byKey = new Map<string, Asset>();
  const order: string[] = [];

  for (const asset of assets) {
    const key = assetKeyFromModalAsset(asset);

    if (!byKey.has(key)) {
      order.push(key);
      byKey.set(key, asset);

      continue;
    }

    byKey.set(key, preferCatalogAsset(byKey.get(key)!, asset));
  }

  return order.map((key) => byKey.get(key)!);
}

function walletTokenKey(token: WalletToken): string {
  return assetDedupeKey(token.chainLocalId, walletTokenContract(token));
}

function walletTokenMatchesSearch(token: WalletToken, queryLower: string): boolean {
  return [token.symbol, token.name, token.tokenAddress].some((value) =>
    value?.toLowerCase().includes(queryLower)
  );
}

/**
 * How well a token matches a search, lower is better. An exact symbol comes first, so "weth" finds
 * WETH before "AAVE WETH". `queryLower` must be lowercase.
 */
export function assetSearchMatchRank(
  symbol: string | null | undefined,
  name: string | null | undefined,
  queryLower: string
): number {
  const symbolLower = (symbol || "").toLowerCase();
  const nameLower = (name || "").toLowerCase();

  if (symbolLower === queryLower) return 0;
  if (symbolLower.startsWith(queryLower)) return 1;
  if (symbolLower.includes(queryLower)) return 2;
  if (nameLower.startsWith(queryLower)) return 3;
  if (nameLower.includes(queryLower)) return 4;

  return 5;
}

function assetChainId(asset: Asset): number | undefined {
  return CHAINS_MAP_CG[normalizeAssetPlatformKey(asset.platform)];
}

/** The token's rank in the catalog, higher is better. Tokens without one come last. */
function assetCuratedOrderValue(asset: Asset): number {
  const raw = asset.order;
  const parsed = raw == null ? null : typeof raw === "number" ? raw : Number(raw);

  return parsed != null && Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

/** Puts well-known tokens before the many others with the same symbol. */
function reputationCompare(a: Asset, b: Asset): number {
  const orderA = assetCuratedOrderValue(a);
  const orderB = assetCuratedOrderValue(b);

  if (orderA !== orderB) {
    return orderB - orderA;
  }

  return Number(b.favorite === true) - Number(a.favorite === true);
}

function isHeldAsset(asset: Asset): boolean {
  return typeof asset.heldUsdValue === "number";
}

/**
 * Sorts by: the preferred chain, the search match, tokens the user holds by value, the catalog
 * rank, and last the order the tokens came in.
 */
function rankModalAssets(
  assets: Asset[],
  query: string,
  preferredChainId?: number | null
): Asset[] {
  const hasQuery = query.length >= MIN_SEARCH_LENGTH;
  const hasPreferredChain = preferredChainId != null;
  const hasHeld = assets.some(isHeldAsset);

  if (!hasQuery && !hasPreferredChain && !hasHeld) {
    return assets;
  }

  const queryLower = query.toLowerCase();

  return assets
    .map((asset, index) => ({
      asset,
      index,
      chainRank: hasPreferredChain ? (assetChainId(asset) === preferredChainId ? 0 : 1) : 0,
      matchRank: hasQuery ? assetSearchMatchRank(asset.symbol, asset.name, queryLower) : 0,
      heldRank: isHeldAsset(asset) ? 0 : 1,
      heldUsdValue: asset.heldUsdValue ?? 0,
    }))
    .sort((a, b) => {
      if (a.chainRank !== b.chainRank) {
        return a.chainRank - b.chainRank;
      }

      if (a.matchRank !== b.matchRank) {
        return a.matchRank - b.matchRank;
      }

      if (a.heldRank !== b.heldRank) {
        return a.heldRank - b.heldRank;
      }

      if (a.heldUsdValue !== b.heldUsdValue) {
        return b.heldUsdValue - a.heldUsdValue;
      }

      const reputation = reputationCompare(a.asset, b.asset);

      if (reputation !== 0) {
        return reputation;
      }

      return a.index - b.index;
    })
    .map((entry) => entry.asset);
}

function dedupeApiPreserveOrder(apiAssets: Asset[]): Asset[] {
  const seenKeys = new Set<string>();

  return apiAssets.filter((asset) => {
    const key = assetKeyFromModalAsset(asset);
    if (seenKeys.has(key) || !hasValidTokenDisplayMeta(asset)) return false;

    seenKeys.add(key);

    return true;
  });
}

const usdValueOf = (token: WalletToken): number => parseFloat(String(token.usdValue)) || 0;

/** Merges the user's own tokens into the tokens from the catalog, without duplicates. */
export function buildModalAssetList(
  apiAssets: Asset[],
  walletTokens: WalletToken[] | undefined,
  chainLocalId: string,
  searchQuery?: string,
  preferredChainId?: number | null
): Asset[] {
  const query = (searchQuery ?? "").trim();
  const isSearching = query.length >= MIN_SEARCH_LENGTH;
  const catalogAssets = dedupeApiPreserveOrder(apiAssets);
  const catalogByKey = new Map(
    catalogAssets.map((asset) => [assetKeyFromModalAsset(asset), asset] as const)
  );

  const heldAssets = filterWalletTokensByTradeChain(walletTokens, chainLocalId)
    .filter(hasValidTokenDisplayMeta)
    .filter((token) => !isSearching || walletTokenMatchesSearch(token, query.toLowerCase()))
    .sort((first, second) => usdValueOf(second) - usdValueOf(first))
    .map((token) => ({
      ...(catalogByKey.get(walletTokenKey(token)) ?? walletTokenToAsset(token)),
      heldUsdValue: usdValueOf(token),
    }));

  return rankModalAssets(
    dedupeModalAssetsPreservingOrder([...heldAssets, ...catalogAssets]),
    query,
    preferredChainId
  );
}
