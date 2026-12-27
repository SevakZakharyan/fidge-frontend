import { CHAIN_DETAILS_BY_ID, NATIVE_TOKEN_APP_ICON_BY_CHAIN_ID } from "@/shared";

export const CRYPTO_ASSET_LOGO_PLACEHOLDER = "/icons/common/no-token-logo.svg";

/**
 * Moralis no longer serves these native token logos, but its wallet API still returns their URLs.
 * The bundled chain icon is shown instead. The captured part is a hex chain id or a Moralis name.
 */
const MORALIS_NATIVE_LOGO_RE = /\/\/cdn\.moralis\.io\/([^/]+)\/0x\.png/i;

/** Names that Moralis uses for chains. */
const MORALIS_SLUG_TO_CHAIN_ID: Record<string, number> = {
  eth: 1,
  ethereum: 1,
  optimism: 10,
  bsc: 56,
  gnosis: 100,
  polygon: 137,
  base: 8453,
  arbitrum: 42161,
  avalanche: 43114,
  linea: 59144,
};

function toPublicPath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}

/** Bundled icons by hex chain id and by Moralis name. */
const MORALIS_NATIVE_ICON: Record<string, string> = (() => {
  const bySegment: Record<string, string> = {};

  for (const [chainIdKey, iconPath] of Object.entries(NATIVE_TOKEN_APP_ICON_BY_CHAIN_ID)) {
    if (!iconPath) continue;

    const hex = CHAIN_DETAILS_BY_ID[Number(chainIdKey)]?.chainId;
    if (hex) {
      bySegment[hex.toLowerCase()] = toPublicPath(iconPath);
    }
  }

  for (const [slug, chainId] of Object.entries(MORALIS_SLUG_TO_CHAIN_ID)) {
    const iconPath = NATIVE_TOKEN_APP_ICON_BY_CHAIN_ID[chainId];
    if (iconPath) {
      bySegment[slug] = toPublicPath(iconPath);
    }
  }

  return bySegment;
})();

export function resolveCryptoAssetImageSrc(src: string | null | undefined): string {
  if (src == null) {
    return CRYPTO_ASSET_LOGO_PLACEHOLDER;
  }

  const trimmed = String(src).trim();
  if (trimmed === "") {
    return CRYPTO_ASSET_LOGO_PLACEHOLDER;
  }

  const moralisNative = MORALIS_NATIVE_LOGO_RE.exec(trimmed);
  if (moralisNative) {
    return MORALIS_NATIVE_ICON[moralisNative[1].toLowerCase()] ?? CRYPTO_ASSET_LOGO_PLACEHOLDER;
  }

  return trimmed;
}
