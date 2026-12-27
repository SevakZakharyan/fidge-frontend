import Asset from "@/types/asset";

/**
 * Whether a token can be selected without a warning. A token is trusted when the catalog ranks it
 * or marks it as a favorite, or when the backend matched it to the catalog.
 */
export function resolveAssetTrust(asset: Asset): boolean {
  if (asset.isBlocked === true || asset.possibleSpam === true) {
    return false;
  }

  const orderValue = asset.order;
  const parsedOrder =
    orderValue == null ? null : typeof orderValue === "number" ? orderValue : Number(orderValue);
  const hasExplicitOrder = parsedOrder != null && Number.isFinite(parsedOrder);

  if (hasExplicitOrder || asset.favorite === true) {
    return true;
  }

  if (asset.isTrusted === true) {
    return true;
  }

  return false;
}
