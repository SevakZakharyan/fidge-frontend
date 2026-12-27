import { describe, expect, it } from "vitest";

import Asset from "@/types/asset";
import type { WalletToken } from "@/redux/features/walletSlice";
import { SOLANA_LI_FI_NATIVE_SOL } from "@/shared";
import {
  assetDedupeKey,
  assetSearchMatchRank,
  buildModalAssetList,
  normalizeContractForKey,
  walletTokenToAsset,
} from "@/utils/modal-wallet-asset-list";

describe("normalizeContractForKey", () => {
  it("maps native sentinels to native", () => {
    expect(normalizeContractForKey("native")).toBe("native");
    expect(normalizeContractForKey("0xEeEeEeEeEeEeEeEeEeEeEeEeEeEeEeEeEeEeEeEe")).toBe("native");
    expect(normalizeContractForKey("0x0000000000000000000000000000000000000000")).toBe("native");
    expect(normalizeContractForKey("0x0000000000000000000000000000000000001010")).toBe("native");
    expect(normalizeContractForKey(SOLANA_LI_FI_NATIVE_SOL)).toBe("native");
  });
});

describe("buildModalAssetList native dedupe", () => {
  const catalogEthereum: Asset = {
    id: "14291",
    assetLocalId: "ethereum",
    name: "Ethereum",
    logoSrc: "https://example.com/eth.png",
    symbol: "eth",
    platform: "ethereum",
    contractAddress: "native",
    decimals: 18,
    order: 100,
    favorite: true,
  };

  const walletEther: WalletToken = {
    tokenAddress: null,
    name: "Ether",
    symbol: "ETH",
    logo: "",
    thumbnail: "",
    decimals: 18,
    balance: "0",
    balanceFormatted: "1",
    possibleSpam: false,
    verifiedContract: true,
    nativeToken: true,
    usdPrice: 3000,
    usdPrice24hrPercentChange: 0,
    usdPrice24hrUsdChange: 0,
    usdValue: "3000",
    usdValue24hrUsdChange: null,
    portfolioPercentage: 50,
    totalSupply: null,
    totalSupplyFormatted: null,
    percentageRelativeToTotalSupply: null,
    chainHexId: "0x1",
    chainLocalId: "ethereum",
  };

  it("merges wallet Ether and catalog Ethereum into one row", () => {
    const list = buildModalAssetList([catalogEthereum], [walletEther], "ethereum");

    expect(list).toHaveLength(1);
    expect(list[0].name).toBe("Ethereum");
    expect(list[0].assetLocalId).toBe("ethereum");
    expect(list[0].order).toBe(100);
  });

  it("dedupes catalog rows that use 0xeee sentinel vs native", () => {
    const wrappedStyle: Asset = {
      ...catalogEthereum,
      id: "weth-style",
      assetLocalId: "ethereum-wrapped",
      name: "Ether",
      contractAddress: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
    };

    const list = buildModalAssetList([catalogEthereum, wrappedStyle], undefined, "ethereum");

    expect(list).toHaveLength(1);
    expect(assetDedupeKey(list[0].platform, list[0].contractAddress)).toBe("ethereum-native");
  });
});

describe("assetSearchMatchRank", () => {
  it("ranks exact symbol match highest, then symbol prefix/substring, then name", () => {
    expect(assetSearchMatchRank("WETH", "Wrapped Ether", "weth")).toBe(0);
    expect(assetSearchMatchRank("WETHER", "Wrapped Ether", "weth")).toBe(1);
    expect(assetSearchMatchRank("AAVEWETH", "Aave WETH", "weth")).toBe(2);
    expect(assetSearchMatchRank("XYZ", "Wethaway Token", "weth")).toBe(3);
    expect(assetSearchMatchRank("XYZ", "Some Weth Coin", "weth")).toBe(4);
    expect(assetSearchMatchRank("XYZ", "No Match", "weth")).toBe(5);
  });
});

describe("buildModalAssetList search ranking", () => {
  function catalogAsset(overrides: Partial<Asset>): Asset {
    return {
      id: "id",
      assetLocalId: "local",
      name: "Token",
      logoSrc: "https://example.com/t.png",
      symbol: "TKN",
      platform: "ethereum",
      contractAddress: "0x0000000000000000000000000000000000000001",
      decimals: 18,
      ...overrides,
    };
  }

  const aaveWeth = catalogAsset({
    id: "aave-weth",
    assetLocalId: "aave-weth",
    name: "AAVE WETH",
    symbol: "aWETH",
    platform: "ethereum",
    contractAddress: "0x00000000000000000000000000000000000000aa",
  });

  const weth = catalogAsset({
    id: "weth",
    assetLocalId: "weth",
    name: "Wrapped Ether",
    symbol: "WETH",
    platform: "ethereum",
    contractAddress: "0x00000000000000000000000000000000000000bb",
  });

  it('ranks the exact WETH symbol above "AAVE WETH" even when the backend returns AAVE WETH first', () => {
    const list = buildModalAssetList([aaveWeth, weth], undefined, "all-networks", "weth");

    expect(list.map((a) => a.symbol)).toEqual(["WETH", "aWETH"]);
  });

  it("runs the ranking for a 2-character query (the minimum search length)", () => {
    // "we": WETH matches symbol-starts-with (tier 1); WTR only matches by name (tier 3).
    const weather = catalogAsset({
      id: "weather",
      assetLocalId: "weather",
      name: "Weather Token",
      symbol: "WTR",
      platform: "ethereum",
      contractAddress: "0x00000000000000000000000000000000000000dd",
    });

    // Backend returns the weaker (name-only) match first; the 2-char query must still reorder it.
    const list = buildModalAssetList([weather, weth], undefined, "all-networks", "we");

    expect(list.map((a) => a.symbol)).toEqual(["WETH", "WTR"]);
  });

  it("does not reorder below the 2-character minimum (preserves default list order)", () => {
    const weather = catalogAsset({
      id: "weather",
      assetLocalId: "weather",
      name: "Weather Token",
      symbol: "WTR",
      platform: "ethereum",
      contractAddress: "0x00000000000000000000000000000000000000dd",
    });

    // "w" is below the minimum → ranking is skipped and backend order is preserved.
    const list = buildModalAssetList([weather, weth], undefined, "all-networks", "w");

    expect(list.map((a) => a.symbol)).toEqual(["WTR", "WETH"]);
  });

  it("sorts same-chain tokens above other-chain tokens for the same query", () => {
    const wethBase = catalogAsset({
      id: "weth-base",
      assetLocalId: "weth-base",
      name: "Wrapped Ether",
      symbol: "WETH",
      platform: "base",
      contractAddress: "0x00000000000000000000000000000000000000cc",
    });

    // Backend returns the Base WETH first; the first token is on Ethereum (chainId 1).
    const list = buildModalAssetList([wethBase, weth], undefined, "all-networks", "weth", 1);

    expect(list.map((a) => a.platform)).toEqual(["ethereum", "base"]);
  });

  it("keeps a same-chain exact match at the very top (chain beats match tier)", () => {
    // Ethereum "AAVE WETH" (weaker match, preferred chain) vs Base "WETH" (exact, other chain).
    const wethBase = catalogAsset({
      id: "weth-base",
      assetLocalId: "weth-base",
      name: "Wrapped Ether",
      symbol: "WETH",
      platform: "base",
      contractAddress: "0x00000000000000000000000000000000000000cc",
    });

    const list = buildModalAssetList([wethBase, aaveWeth], undefined, "all-networks", "weth", 1);

    // Same-chain first: Ethereum aWETH leads despite Base WETH being an exact symbol match.
    expect(list.map((a) => a.platform)).toEqual(["ethereum", "base"]);
    expect(list[0].symbol).toBe("aWETH");
  });

  it("within one match tier, a curated token outranks a niche derivative the backend returned first", () => {
    // Both are exact-symbol "WETH" matches (same tier, same chain) — reputation must break the tie.
    const nicheBridgedWeth = catalogAsset({
      id: "niche-weth",
      assetLocalId: "niche-weth",
      name: "Some Bridged WETH",
      symbol: "WETH",
      platform: "ethereum",
      contractAddress: "0x00000000000000000000000000000000000000e1",
      order: null,
      favorite: false,
    });
    const curatedWeth = catalogAsset({
      id: "curated-weth",
      assetLocalId: "curated-weth",
      name: "Wrapped Ether",
      symbol: "WETH",
      platform: "ethereum",
      contractAddress: "0x00000000000000000000000000000000000000e2",
      order: 40,
      favorite: true,
    });

    // Backend returns the niche variant first; the curated WETH must still surface above it.
    const list = buildModalAssetList(
      [nicheBridgedWeth, curatedWeth],
      undefined,
      "all-networks",
      "weth"
    );

    expect(list.map((a) => a.contractAddress)).toEqual([
      curatedWeth.contractAddress,
      nicheBridgedWeth.contractAddress,
    ]);
  });

  it("ranks a higher curated order above a lower one within the same tier", () => {
    const topTier = catalogAsset({
      id: "weth-top",
      assetLocalId: "weth-top",
      name: "Wrapped Ether",
      symbol: "WETH",
      platform: "ethereum",
      contractAddress: "0x00000000000000000000000000000000000000f1",
      order: 40,
    });
    const lowerTier = catalogAsset({
      id: "weth-lower",
      assetLocalId: "weth-lower",
      name: "Arbitrum Bridged WETH",
      symbol: "WETH",
      platform: "ethereum",
      contractAddress: "0x00000000000000000000000000000000000000f2",
      order: 20,
    });

    // Backend order puts the lower-ranked one first; higher curated order wins.
    const list = buildModalAssetList([lowerTier, topTier], undefined, "all-networks", "weth");

    expect(list.map((a) => a.contractAddress)).toEqual([
      topTier.contractAddress,
      lowerTier.contractAddress,
    ]);
  });

  it("falls back to backend order for equal-reputation same-tier matches", () => {
    // Two un-curated exact matches (order null, not favorite) → incoming/backend order preserved.
    const firstFromBackend = catalogAsset({
      id: "weth-a",
      assetLocalId: "weth-a",
      name: "Avalanche Bridged WETH",
      symbol: "WETH",
      platform: "ethereum",
      contractAddress: "0x0000000000000000000000000000000000000a01",
    });
    const secondFromBackend = catalogAsset({
      id: "weth-b",
      assetLocalId: "weth-b",
      name: "Binance-Peg WETH",
      symbol: "WETH",
      platform: "ethereum",
      contractAddress: "0x0000000000000000000000000000000000000b01",
    });

    const list = buildModalAssetList(
      [firstFromBackend, secondFromBackend],
      undefined,
      "all-networks",
      "weth"
    );

    expect(list.map((a) => a.contractAddress)).toEqual([
      firstFromBackend.contractAddress,
      secondFromBackend.contractAddress,
    ]);
  });
});

describe("buildModalAssetList held-token ranking", () => {
  function catalogAsset(overrides: Partial<Asset>): Asset {
    return {
      id: "id",
      assetLocalId: "local",
      name: "Token",
      logoSrc: "https://example.com/t.png",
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
      name: "Held Token",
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

  it("floats a held token above a higher-curated-order token the user does NOT hold (default list)", () => {
    // The regression: reputation (`order` desc) used to outrank held-ness, pushing the user's own
    // asset below a curated-but-unheld token. Held must now win.
    const unheldHighOrder = catalogAsset({
      id: "blue-chip",
      assetLocalId: "blue-chip",
      name: "Blue Chip",
      symbol: "BLUE",
      contractAddress: "0x00000000000000000000000000000000000000a1",
      order: 100,
      favorite: true,
    });
    const heldCatalogRow = catalogAsset({
      id: "held-cat",
      assetLocalId: "held-cat",
      name: "Held Token",
      symbol: "HELD",
      contractAddress: "0x00000000000000000000000000000000000000ff",
      order: 10,
    });
    const held = walletToken({ usdValue: "250" });

    // Backend returns the blue-chip first; the held token must still lead the default list.
    const list = buildModalAssetList([unheldHighOrder, heldCatalogRow], [held], "ethereum");

    expect(list.map((a) => a.symbol)).toEqual(["HELD", "BLUE"]);
  });

  it("keeps held-first even with a preferred chain set (the real regression condition)", () => {
    const unheldHighOrder = catalogAsset({
      id: "blue-chip",
      assetLocalId: "blue-chip",
      name: "Blue Chip",
      symbol: "BLUE",
      contractAddress: "0x00000000000000000000000000000000000000a1",
      order: 100,
    });
    const heldCatalogRow = catalogAsset({
      symbol: "HELD",
      name: "Held Token",
      contractAddress: "0x00000000000000000000000000000000000000ff",
      order: null,
    });
    const held = walletToken({ usdValue: "5" });

    // preferredChainId = 1 (ethereum); both tokens are on ethereum, so chain is a wash and
    // held-ness must decide — held BLUE-beater leads despite BLUE's far higher curated order.
    const list = buildModalAssetList([unheldHighOrder, heldCatalogRow], [held], "ethereum", "", 1);

    expect(list.map((a) => a.symbol)).toEqual(["HELD", "BLUE"]);
  });

  it("orders multiple held tokens by USD value desc", () => {
    const small = walletToken({
      symbol: "SML",
      name: "Small Bag",
      tokenAddress: "0x0000000000000000000000000000000000000011",
      usdValue: "5",
    });
    const big = walletToken({
      symbol: "BIG",
      name: "Big Bag",
      tokenAddress: "0x0000000000000000000000000000000000000022",
      usdValue: "9000",
    });
    const mid = walletToken({
      symbol: "MID",
      name: "Mid Bag",
      tokenAddress: "0x0000000000000000000000000000000000000033",
      usdValue: "300",
    });

    // No catalog rows → all three are synthetic wallet assets; USD value orders them.
    const list = buildModalAssetList([], [small, big, mid], "ethereum");

    expect(list.map((a) => a.symbol)).toEqual(["BIG", "MID", "SML"]);
  });

  it("still ranks an exact-symbol match first when searching, even over a held substring match", () => {
    // User holds "AAVE WETH" (substring match, tier 2). An unheld exact "WETH" must still win.
    const exactWeth = catalogAsset({
      id: "weth",
      assetLocalId: "weth",
      name: "Wrapped Ether",
      symbol: "WETH",
      contractAddress: "0x00000000000000000000000000000000000000bb",
      order: null,
    });
    const heldAaveWethCatalog = catalogAsset({
      id: "aave-weth",
      assetLocalId: "aave-weth",
      name: "AAVE WETH",
      symbol: "aWETH",
      contractAddress: "0x00000000000000000000000000000000000000aa",
      order: 5,
    });
    const heldAaveWeth = walletToken({
      symbol: "aWETH",
      name: "AAVE WETH",
      tokenAddress: "0x00000000000000000000000000000000000000aa",
      usdValue: "5000",
    });

    const list = buildModalAssetList(
      [heldAaveWethCatalog, exactWeth],
      [heldAaveWeth],
      "all-networks",
      "weth"
    );

    // Exact WETH (tier 0) beats the held substring match (tier 2); held still surfaces at #2.
    expect(list.map((a) => a.symbol)).toEqual(["WETH", "aWETH"]);
  });

  it("surfaces a held match above an equal-tier non-held match when searching", () => {
    // Two exact-symbol "WETH" matches, same chain/tier: the held one wins even though the
    // non-held one has a higher curated order (held sits above reputation).
    const unheldCuratedWeth = catalogAsset({
      id: "weth-curated",
      assetLocalId: "weth-curated",
      name: "Wrapped Ether",
      symbol: "WETH",
      contractAddress: "0x00000000000000000000000000000000000000c1",
      order: 90,
    });
    const heldWethCatalog = catalogAsset({
      id: "weth-held",
      assetLocalId: "weth-held",
      name: "Bridged WETH",
      symbol: "WETH",
      contractAddress: "0x00000000000000000000000000000000000000c2",
      order: null,
    });
    const heldWeth = walletToken({
      symbol: "WETH",
      name: "Bridged WETH",
      tokenAddress: "0x00000000000000000000000000000000000000c2",
      usdValue: "42",
    });

    const list = buildModalAssetList(
      [unheldCuratedWeth, heldWethCatalog],
      [heldWeth],
      "all-networks",
      "weth"
    );

    expect(list.map((a) => a.contractAddress)).toEqual([
      heldWethCatalog.contractAddress,
      unheldCuratedWeth.contractAddress,
    ]);
  });

  it("marks held rows with heldUsdValue and leaves non-held rows without it", () => {
    const unheld = catalogAsset({
      id: "blue-chip",
      assetLocalId: "blue-chip",
      name: "Blue Chip",
      symbol: "BLUE",
      contractAddress: "0x00000000000000000000000000000000000000a1",
      order: 100,
    });
    const held = walletToken({ usdValue: "77" });

    const list = buildModalAssetList([unheld], [held], "ethereum");
    const heldRow = list.find((a) => a.symbol === "HELD");
    const unheldRow = list.find((a) => a.symbol === "BLUE");

    expect(heldRow?.heldUsdValue).toBe(77);
    expect(unheldRow?.heldUsdValue).toBeUndefined();
  });
});

describe("walletTokenToAsset trust mapping", () => {
  /** A Solana USDC wallet token; `catalogTrust` is what the backend now stamps on it. */
  function makeSolanaUsdcWalletToken(overrides: Partial<WalletToken> = {}): WalletToken {
    return {
      tokenAddress: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      name: "USD Coin",
      symbol: "USDC",
      logo: "",
      thumbnail: "",
      decimals: 6,
      balance: "0",
      balanceFormatted: "100",
      possibleSpam: false,
      verifiedContract: false, // Solana carries no Moralis flag — the old heuristic would fail here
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
      chainHexId: "0x1f5",
      chainLocalId: "solana",
      ...overrides,
    };
  }

  it("marks a catalog-trusted Solana token as trusted despite no Moralis verification", () => {
    const asset = walletTokenToAsset(makeSolanaUsdcWalletToken({ catalogTrust: "trusted" }));

    expect(asset.isTrusted).toBe(true);
    expect(asset.isBlocked).toBe(false);
  });

  it("marks a catalog-blocked token as blocked", () => {
    const asset = walletTokenToAsset(makeSolanaUsdcWalletToken({ catalogTrust: "blocked" }));

    expect(asset.isBlocked).toBe(true);
    expect(asset.isTrusted).toBe(false);
  });

  it("leaves an unlisted token untrusted (→ Caution)", () => {
    const asset = walletTokenToAsset(makeSolanaUsdcWalletToken({ catalogTrust: "unlisted" }));

    expect(asset.isTrusted).toBe(false);
    expect(asset.isBlocked).toBe(false);
  });

  it("falls back to the Moralis heuristic when catalogTrust is absent (pre-deploy cache)", () => {
    const verifiedEvmToken = makeSolanaUsdcWalletToken({
      catalogTrust: undefined,
      chainLocalId: "ethereum",
      verifiedContract: true,
      possibleSpam: false,
    });

    expect(walletTokenToAsset(verifiedEvmToken).isTrusted).toBe(true);
  });
});
