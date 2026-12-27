import { describe, it, expect } from "vitest";

import { CRYPTO_ASSET_LOGO_PLACEHOLDER, resolveCryptoAssetImageSrc } from "@/utils/asset-image-src";

const moralisNative = (segment: string) => `https://cdn.moralis.io/${segment}/0x.png`;

describe("resolveCryptoAssetImageSrc", () => {
  it("returns the placeholder for null / undefined / empty / whitespace", () => {
    expect(resolveCryptoAssetImageSrc(null)).toBe(CRYPTO_ASSET_LOGO_PLACEHOLDER);
    expect(resolveCryptoAssetImageSrc(undefined)).toBe(CRYPTO_ASSET_LOGO_PLACEHOLDER);
    expect(resolveCryptoAssetImageSrc("")).toBe(CRYPTO_ASSET_LOGO_PLACEHOLDER);
    expect(resolveCryptoAssetImageSrc("   ")).toBe(CRYPTO_ASSET_LOGO_PLACEHOLDER);
  });

  it("passes through a normal (non-Moralis-native) URL untouched, trimming whitespace", () => {
    expect(resolveCryptoAssetImageSrc("https://example.com/logo.png")).toBe(
      "https://example.com/logo.png"
    );
    expect(resolveCryptoAssetImageSrc("  /icons/chains/ether.svg  ")).toBe(
      "/icons/chains/ether.svg"
    );
  });

  it("rewrites dead Moralis native logos by HEX chain id to a bundled, root-absolute icon", () => {
    expect(resolveCryptoAssetImageSrc(moralisNative("0x1"))).toBe("/icons/chains/ether.svg");
    expect(resolveCryptoAssetImageSrc(moralisNative("0x89"))).toBe("/icons/chains/polygon.svg");
    expect(resolveCryptoAssetImageSrc(moralisNative("0xa4b1"))).toBe("/icons/chains/arbitrum.svg");
  });

  it("rewrites dead Moralis native logos by SLUG", () => {
    expect(resolveCryptoAssetImageSrc(moralisNative("eth"))).toBe("/icons/chains/ether.svg");
    expect(resolveCryptoAssetImageSrc(moralisNative("bsc"))).toBe("/icons/chains/bnb.svg");
    expect(resolveCryptoAssetImageSrc(moralisNative("avalanche"))).toBe(
      "/icons/chains/avalanche.svg"
    );
  });

  // Regression: these registry chains were MISSING from the old hand-maintained table, so their
  // native icons fell back to the placeholder even though we ship the icon. Data-driven now covers them.
  it("covers registry chains the old hardcoded table omitted (zkSync / Unichain / Sonic)", () => {
    expect(resolveCryptoAssetImageSrc(moralisNative("0x144"))).toBe("/icons/chains/zkSyncEra.svg");
    expect(resolveCryptoAssetImageSrc(moralisNative("0x82"))).toBe("/icons/chains/unichain.svg");
    expect(resolveCryptoAssetImageSrc(moralisNative("0x92"))).toBe("/icons/chains/sonic.svg");
  });

  it("is case-insensitive on the chain segment", () => {
    expect(resolveCryptoAssetImageSrc(moralisNative("ETH"))).toBe("/icons/chains/ether.svg");
    expect(resolveCryptoAssetImageSrc(moralisNative("0XA4B1"))).toBe("/icons/chains/arbitrum.svg");
  });

  it("falls back to the placeholder for an unknown Moralis chain segment", () => {
    expect(resolveCryptoAssetImageSrc(moralisNative("does-not-exist"))).toBe(
      CRYPTO_ASSET_LOGO_PLACEHOLDER
    );
  });
});
