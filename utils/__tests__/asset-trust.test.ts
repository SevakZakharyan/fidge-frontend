import { describe, expect, it } from "vitest";

import Asset from "@/types/asset";
import { resolveAssetTrust } from "@/utils/asset-trust";

/** Minimal asset with only the fields under test; the rest are irrelevant to trust. */
function makeAsset(overrides: Partial<Asset>): Asset {
  return {
    id: "1",
    assetLocalId: "token",
    name: "Token",
    logoSrc: "",
    symbol: "TKN",
    platform: "ethereum",
    contractAddress: "0xabc",
    decimals: 18,
    ...overrides,
  };
}

describe("resolveAssetTrust", () => {
  describe("hard denials", () => {
    it("denies blocked tokens even when otherwise trusted", () => {
      expect(resolveAssetTrust(makeAsset({ isBlocked: true, favorite: true, order: 100 }))).toBe(
        false
      );
    });

    it("denies spam-flagged tokens even when verified", () => {
      expect(resolveAssetTrust(makeAsset({ possibleSpam: true, verifiedContract: true }))).toBe(
        false
      );
    });
  });

  describe("curated catalog signal", () => {
    it("trusts tokens with an explicit numeric order", () => {
      expect(resolveAssetTrust(makeAsset({ order: 40 }))).toBe(true);
    });

    it("trusts tokens with order 0 (falsy but explicit)", () => {
      expect(resolveAssetTrust(makeAsset({ order: 0 }))).toBe(true);
    });

    it("trusts tokens with a numeric-string order", () => {
      expect(resolveAssetTrust(makeAsset({ order: "40" as unknown as number }))).toBe(true);
    });

    it("trusts favorite tokens", () => {
      expect(resolveAssetTrust(makeAsset({ favorite: true }))).toBe(true);
    });

    it("does not trust a null order on its own", () => {
      expect(resolveAssetTrust(makeAsset({ order: null }))).toBe(false);
    });
  });

  describe("authoritative wallet trust (backend catalogTrust → isTrusted)", () => {
    it("trusts a wallet token the backend marked isTrusted, with no catalog order/favorite", () => {
      // Wallet-held USDC-on-Solana: synthetic id, not in the loaded favorites slice, but the
      // backend stamped it isTrusted from the curated catalog. This is the Solana/TON fix.
      const walletUsdcSolana = makeAsset({
        id: "wallet-solana-epjfwdd5aufqssqem2qn1xzybapc8g4weggkzwytdt1v",
        assetLocalId: "wallet-solana-epjfwdd5aufqssqem2qn1xzybapc8g4weggkzwytdt1v",
        platform: "solana",
        symbol: "USDC",
        isTrusted: true,
        order: null,
      });

      expect(resolveAssetTrust(walletUsdcSolana)).toBe(true);
    });

    it("does NOT trust a wallet token the backend left un-curated (isTrusted not set)", () => {
      const uncuratedWalletToken = makeAsset({
        id: "wallet-solana-somerandommint",
        platform: "solana",
        order: null,
      });

      expect(resolveAssetTrust(uncuratedWalletToken)).toBe(false);
    });

    it("no longer trusts on the EVM-only verifiedContract flag alone (catalog is authoritative)", () => {
      const moralisVerifiedButUncurated = makeAsset({
        id: "wallet-ethereum-0xdeadbeef",
        verifiedContract: true,
        possibleSpam: false,
        order: null,
      });

      expect(resolveAssetTrust(moralisVerifiedButUncurated)).toBe(false);
    });
  });

  describe("conservative defaults", () => {
    it("does not trust an unranked, non-favorite catalog token", () => {
      // Typical search result: favorite:false, order:null, no verification metadata.
      expect(resolveAssetTrust(makeAsset({ favorite: false, order: null }))).toBe(false);
    });

    it("does not trust a token with no trust metadata at all", () => {
      expect(resolveAssetTrust(makeAsset({}))).toBe(false);
    });
  });
});
