import { describe, expect, it } from "vitest";

import Asset from "@/types/asset";
import type { WalletToken } from "@/redux/features/walletSlice";
import {
  assetSearchMatchRank,
  buildModalAssetList,
  filterWalletTokensByTradeChain,
  walletTokenToAsset,
} from "@/utils/modal-wallet-asset-list";

/**
 * Corner-case combinations not covered by the primary modal-wallet-asset-list suite: the
 * chain-vs-held priority interaction, search-rank null-safety, chain filtering, and native mapping.
 */

function catalogAsset(overrides: Partial<Asset>): Asset {
  return {
    id: "id",
    assetLocalId: "local",
    name: "Token",
    logoSrc: "https://x/t.png",
    symbol: "TKN",
    platform: "ethereum",
    contractAddress: "0x0000000000000000000000000000000000000001",
    decimals: 18,
    ...overrides,
  };
}

function walletToken(overrides: Partial<WalletToken>): WalletToken {
  return {
    tokenAddress: "0x00000000000000000000000000000000000000ff",
    name: "Held",
    symbol: "HELD",
    logo: "",
    thumbnail: "",
    decimals: 18,
    balance: "1",
    balanceFormatted: "1",
    possibleSpam: false,
    verifiedContract: true,
    nativeToken: false,
    usdPrice: 1,
    usdPrice24hrPercentChange: 0,
    usdPrice24hrUsdChange: 0,
    usdValue: "100",
    usdValue24hrUsdChange: null,
    portfolioPercentage: 100,
    totalSupply: null,
    totalSupplyFormatted: null,
    percentageRelativeToTotalSupply: null,
    chainHexId: "0x1",
    chainLocalId: "ethereum",
    ...overrides,
  };
}

describe("rank priority: same-chain outranks held (chain is priority 1, held is priority 3)", () => {
  it("a same-chain UNHELD token beats an other-chain HELD token", () => {
    const ethUnheld = catalogAsset({
      id: "eth-tkn",
      assetLocalId: "eth-tkn",
      name: "Eth Token",
      symbol: "ETHTKN",
      platform: "ethereum",
      contractAddress: "0x00000000000000000000000000000000000000e1",
    });
    // Held, but on Base — off the preferred (ethereum) chain.
    const baseHeld = walletToken({
      symbol: "BASETKN",
      name: "Base Token",
      chainLocalId: "base",
      tokenAddress: "0x00000000000000000000000000000000000000b1",
      usdValue: "9999",
    });

    const list = buildModalAssetList([ethUnheld], [baseHeld], "all-networks", "", 1);

    // Same-chain wins over held: ETHTKN (ethereum, unheld) leads the big Base bag.
    expect(list.map((a) => a.symbol)).toEqual(["ETHTKN", "BASETKN"]);
  });
});

describe("assetSearchMatchRank null-safety + case handling", () => {
  it("treats null/undefined symbol and name as no-match (tier 5)", () => {
    expect(assetSearchMatchRank(null, null, "abc")).toBe(5);
    expect(assetSearchMatchRank(undefined, undefined, "abc")).toBe(5);
  });

  it("falls through to name tiers when symbol is absent", () => {
    expect(assetSearchMatchRank(null, "Abc Coin", "abc")).toBe(3); // name starts-with
    expect(assetSearchMatchRank(undefined, "My Abc", "abc")).toBe(4); // name includes
  });

  it("is case-insensitive on both symbol and query", () => {
    expect(assetSearchMatchRank("WeTh", "x", "weth")).toBe(0);
  });
});

describe("filterWalletTokensByTradeChain", () => {
  const eth = walletToken({ chainLocalId: "ethereum", symbol: "E" });
  const base = walletToken({
    chainLocalId: "base",
    symbol: "B",
    tokenAddress: "0x0000000000000000000000000000000000000002",
  });

  it("returns [] for undefined / empty input", () => {
    expect(filterWalletTokensByTradeChain(undefined, "ethereum")).toEqual([]);
    expect(filterWalletTokensByTradeChain([], "ethereum")).toEqual([]);
  });

  it("returns a COPY of all tokens on all-networks (not the same reference)", () => {
    const input = [eth, base];
    const out = filterWalletTokensByTradeChain(input, "all-networks");
    expect(out).toHaveLength(2);
    expect(out).not.toBe(input);
  });

  it("filters to a single chain by chainLocalId", () => {
    expect(filterWalletTokensByTradeChain([eth, base], "base").map((w) => w.symbol)).toEqual(["B"]);
  });
});

describe("walletTokenToAsset native mapping", () => {
  it("maps a nativeToken flag to the native sentinel contract", () => {
    const asset = walletTokenToAsset(
      walletToken({ nativeToken: true, tokenAddress: "0xshould-be-ignored" })
    );
    expect(asset.contractAddress).toBe("native");
  });

  it("maps a null tokenAddress to native as well", () => {
    const asset = walletTokenToAsset(walletToken({ nativeToken: false, tokenAddress: null }));
    expect(asset.contractAddress).toBe("native");
  });

  it("keeps a real ERC-20 contract address", () => {
    const asset = walletTokenToAsset(
      walletToken({
        nativeToken: false,
        tokenAddress: "0x00000000000000000000000000000000000000ab",
      })
    );
    expect(asset.contractAddress).toBe("0x00000000000000000000000000000000000000ab");
  });
});
