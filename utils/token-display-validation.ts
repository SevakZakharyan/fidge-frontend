import Asset from "@/types/asset";

/**
 * Spots broken or phishing token names. The backend cleans its catalog with the same rules, and
 * this also covers tokens added since the last cleanup. Only patterns that real tokens never have
 * are flagged.
 */

type SuspiciousLabelReason =
  | "empty_label"
  | "no_alphanumeric"
  | "symbol_too_long"
  | "symbol_has_whitespace"
  | "symbol_looks_like_url"
  | "label_contains_url_scheme";

/** Real-world symbols sit between 2 and 12 chars; 16 leaves headroom for bridged variants. */
const MAX_SYMBOL_LENGTH = 16;

const ALPHANUMERIC_REGEX = /[\p{L}\p{N}]/u;
const WHITESPACE_ANYWHERE_REGEX = /\s/u;
const URL_SCHEME_REGEX = /https?:\/\/|www\./iu;
const SUSPICIOUS_TLD_REGEX =
  /\.(com|io|xyz|net|org|app|cash|finance|club|site|space|info|live|fund|gift|win|click|link|me|gg|fun|pw|biz|to)\b/iu;

function compactVisible(value: string | null | undefined): string {
  return String(value ?? "").replace(/\s/gu, "");
}

export function hasValidTokenLabel(value: string | null | undefined): boolean {
  return compactVisible(value).length > 0;
}

export function detectSuspiciousLabel(
  name: string | null | undefined,
  symbol: string | null | undefined
): SuspiciousLabelReason | null {
  const nameStr = String(name ?? "");
  const symbolStr = String(symbol ?? "");

  if (compactVisible(nameStr).length === 0 || compactVisible(symbolStr).length === 0) {
    return "empty_label";
  }

  if (!ALPHANUMERIC_REGEX.test(nameStr) || !ALPHANUMERIC_REGEX.test(symbolStr)) {
    return "no_alphanumeric";
  }

  if (symbolStr.length > MAX_SYMBOL_LENGTH) {
    return "symbol_too_long";
  }

  if (WHITESPACE_ANYWHERE_REGEX.test(symbolStr)) {
    return "symbol_has_whitespace";
  }

  if (SUSPICIOUS_TLD_REGEX.test(symbolStr)) {
    return "symbol_looks_like_url";
  }

  if (URL_SCHEME_REGEX.test(nameStr) || URL_SCHEME_REGEX.test(symbolStr)) {
    return "label_contains_url_scheme";
  }

  return null;
}

export function hasValidTokenDisplayMeta(asset: Pick<Asset, "name" | "symbol">): boolean {
  return detectSuspiciousLabel(asset.name, asset.symbol) === null;
}
