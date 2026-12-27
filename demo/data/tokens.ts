import { DEMO_CHAINS } from "@/demo/data/chains";
import { CHAINS_MAP_CG, WRAPPED_NATIVE_BY_CHAIN_ID } from "@/shared";

const NATIVE_CONTRACT = "native";

interface DemoAsset {
  name: string;
  logoSrc: string;
  usdPrice: string;
  priceChange24h: number;
}

export interface DemoToken extends DemoAsset {
  symbol: string;
  platform: string;
  contractAddress: string;
  decimals: number;
  isCurated: boolean;
}

/** The single price table behind quotes, balances, fees and the landing-page price cards. */
export const DEMO_ASSETS = {
  ETH: {
    name: "Ethereum",
    logoSrc: "/icons/chains/ether.svg",
    usdPrice: "3420.50",
    priceChange24h: 2.31,
  },
  BTC: {
    name: "Wrapped Bitcoin",
    logoSrc: "/icons/tokens/wbtc.svg",
    usdPrice: "97250",
    priceChange24h: 1.12,
  },
  BNB: { name: "BNB", logoSrc: "/icons/chains/bnb.svg", usdPrice: "655.20", priceChange24h: -0.84 },
  SOL: {
    name: "Solana",
    logoSrc: "/icons/chains/solana.svg",
    usdPrice: "188.40",
    priceChange24h: 4.07,
  },
  AVAX: {
    name: "Avalanche",
    logoSrc: "/icons/chains/avalanche.svg",
    usdPrice: "38.15",
    priceChange24h: -2.46,
  },
  POL: {
    name: "Polygon",
    logoSrc: "/icons/chains/polygon.svg",
    usdPrice: "0.48",
    priceChange24h: 1.95,
  },
  XDAI: { name: "xDAI", logoSrc: "/icons/chains/gnosis.svg", usdPrice: "1", priceChange24h: 0.01 },
  S: { name: "Sonic", logoSrc: "/icons/chains/sonic.svg", usdPrice: "0.72", priceChange24h: -1.38 },
  TON: {
    name: "Toncoin",
    logoSrc: "/icons/chains/ton.svg",
    usdPrice: "5.24",
    priceChange24h: 3.22,
  },
  USDC: { name: "USD Coin", logoSrc: "/icons/tokens/usdc.svg", usdPrice: "1", priceChange24h: 0 },
  USDT: { name: "Tether", logoSrc: "/icons/tokens/usdt.svg", usdPrice: "1", priceChange24h: 0.01 },
  DAI: { name: "Dai", logoSrc: "/icons/tokens/dai.svg", usdPrice: "1", priceChange24h: -0.01 },
  LINK: {
    name: "Chainlink",
    logoSrc: "/icons/tokens/link.svg",
    usdPrice: "22.40",
    priceChange24h: 5.18,
  },
  UNI: {
    name: "Uniswap",
    logoSrc: "/icons/tokens/uni.svg",
    usdPrice: "12.10",
    priceChange24h: -3.05,
  },
  AAVE: {
    name: "Aave",
    logoSrc: "/icons/tokens/aave.svg",
    usdPrice: "285.60",
    priceChange24h: 2.74,
  },
  GNO: {
    name: "Gnosis",
    logoSrc: "/icons/tokens/gno.svg",
    usdPrice: "265.30",
    priceChange24h: 0.62,
  },
  ARB: {
    name: "Arbitrum",
    logoSrc: "/icons/chains/arbitrum.svg",
    usdPrice: "0.82",
    priceChange24h: -1.71,
  },
  OP: {
    name: "Optimism",
    logoSrc: "/icons/chains/optimism.svg",
    usdPrice: "1.92",
    priceChange24h: 2.08,
  },
  ZK: {
    name: "ZKsync",
    logoSrc: "/icons/chains/zkSyncEra.svg",
    usdPrice: "0.17",
    priceChange24h: -0.93,
  },
  PEPE: {
    name: "Pepe",
    logoSrc: "/no-crypto-asset-logo.svg",
    usdPrice: "0.0000185",
    priceChange24h: 7.64,
  },
  DOGE: {
    name: "Dogecoin",
    logoSrc: "/icons/tokens/doge.svg",
    usdPrice: "0.34",
    priceChange24h: 6.12,
  },
  ADA: {
    name: "Cardano",
    logoSrc: "/icons/tokens/ada.svg",
    usdPrice: "0.95",
    priceChange24h: -1.24,
  },
  TRX: { name: "TRON", logoSrc: "/icons/tokens/trx.svg", usdPrice: "0.26", priceChange24h: 0.88 },
} satisfies Record<string, DemoAsset>;

export type DemoAssetKey = keyof typeof DEMO_ASSETS;

const NATIVE_ASSET_BY_PLATFORM: Record<string, DemoAssetKey> = {
  ethereum: "ETH",
  "polygon-pos": "POL",
  "binance-smart-chain": "BNB",
  "arbitrum-one": "ETH",
  avalanche: "AVAX",
  base: "ETH",
  xdai: "XDAI",
  "optimistic-ethereum": "ETH",
  zksync: "ETH",
  unichain: "ETH",
  solana: "SOL",
  linea: "ETH",
  sonic: "S",
  "the-open-network": "TON",
};

type TokenRow = [
  assetKey: DemoAssetKey,
  contractAddress: string,
  decimals: number,
  symbol?: string,
];

const TOKEN_ROWS_BY_PLATFORM: Record<string, TokenRow[]> = {
  ethereum: [
    ["USDC", "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", 6],
    ["USDT", "0xdac17f958d2ee523a2206206994597c13d831ec7", 6],
    ["DAI", "0x6b175474e89094c44da98b954eedeac495271d0f", 18],
    ["BTC", "0x2260fac5e5542a773aa44fbcfedf7c193bc2c599", 8, "WBTC"],
    ["LINK", "0x514910771af9ca656af840dff83e8264ecf986ca", 18],
    ["UNI", "0x1f9840a85d5af5bf1d1762f925bdaddc4201f984", 18],
    ["AAVE", "0x7fc66500c84a76ad7e9c93437bfc5ac33e2ddae9", 18],
    ["PEPE", "0x6982508145454ce325ddbe47a25d4ec3d2311933", 18],
  ],
  "polygon-pos": [
    ["USDC", "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359", 6],
    ["USDT", "0xc2132d05d31c914a87c6611c10748aeb04b58e8f", 6],
    ["ETH", "0x7ceb23fd6bc0add59e62ac25578270cff1b9f619", 18, "WETH"],
    ["BTC", "0x1bfd67037b42cf73acf2047067bd4f2c47d9bfd6", 8, "WBTC"],
    ["LINK", "0x53e0bca35ec356bd5dddfebbd1fc0fd03fabad39", 18],
  ],
  "binance-smart-chain": [
    ["USDT", "0x55d398326f99059ff775485246999027b3197955", 18],
    ["USDC", "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d", 18],
    ["ETH", "0x2170ed0880ac9a755fd29b2688956bd959f933f8", 18],
    ["DAI", "0x1af3f329e8be154074d8769d1ffa4ee058b1dbc3", 18],
  ],
  "arbitrum-one": [
    ["USDC", "0xaf88d065e77c8cc2239327c5edb3a432268e5831", 6],
    ["USDT", "0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9", 6],
    ["ARB", "0x912ce59144191c1204e64559fe8253a0e49e6548", 18],
    ["BTC", "0x2f2a2543b76a4166549f7aab2e75bef0aefc5b0f", 8, "WBTC"],
    ["LINK", "0xf97f4df75117a78c1a5a0dbb814af92458539fb4", 18],
  ],
  avalanche: [
    ["USDC", "0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e", 6],
    ["USDT", "0x9702230a8ea53601f5cd2dc00fdbc13d4df4a8c7", 6],
  ],
  base: [
    ["USDC", "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", 6],
    ["DAI", "0x50c5725949a6f0c72e6c4a641f24049a917db0cb", 18],
  ],
  xdai: [
    ["USDC", "0xddafbb505ad214d7b80b1f830fccc89b60fb7a83", 6],
    ["GNO", "0x9c58bacc331c9aa871afd802db6379a98e80cedb", 18],
    ["ETH", "0x6a023ccd1ff6f2045c3309768ead9e68f978f6e1", 18, "WETH"],
  ],
  "optimistic-ethereum": [
    ["USDC", "0x0b2c639c533813f4aa9d7837caf62653d097ff85", 6],
    ["USDT", "0x94b008aa00579c1307b0ef2c499ad98a8ce58e58", 6],
    ["OP", "0x4200000000000000000000000000000000000042", 18],
  ],
  zksync: [
    ["USDC", "0x1d17cbcf0d6d143135ae902365d2e5e2a16538d4", 6],
    ["ZK", "0x5a7d6b2f92c77fad6ccabd7ee0624e64907eaf3e", 18],
  ],
  unichain: [
    ["USDC", "0x078d782b760474a361dda0af3839290b0ef57ad6", 6],
    ["UNI", "0x8f187aa05619a017077f5308904739877ce9ea21", 18],
  ],
  solana: [
    ["USDC", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", 6],
    ["USDT", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", 6],
  ],
  linea: [
    ["USDC", "0x176211869ca2b568f2a7d4ee941e073a821ee1ff", 6],
    ["USDT", "0xa219439258ca9da29e9cc4ce5596924745e12b93", 6],
  ],
  sonic: [["USDC", "0x29219dd400f2bf60e5a23d13be72b486d4038894", 6]],
  "the-open-network": [["USDT", "EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs", 6]],
};

/** Left outside the curated list so visitors can see the original untrusted-token warning. */
const UNCURATED_ASSETS: DemoAssetKey[] = ["PEPE"];

/** ETH is native to several networks, and the token list shows no network badge for native coins. */
const tokenName = (assetKey: DemoAssetKey, platform: string, contractAddress: string): string => {
  const { name } = DEMO_ASSETS[assetKey];

  if (contractAddress === WRAPPED_NATIVE_BY_CHAIN_ID[CHAINS_MAP_CG[platform]]?.contractAddress) {
    return `Wrapped ${name}`;
  }

  if (assetKey === "ETH" && contractAddress === NATIVE_CONTRACT && platform !== "ethereum") {
    return `${DEMO_CHAINS.find((chain) => chain.chainLocalId === platform)?.name} ETH`;
  }

  return name;
};

const buildPlatformTokens = (platform: string): DemoToken[] => {
  const chainId = CHAINS_MAP_CG[platform];
  const nativeAssetKey = NATIVE_ASSET_BY_PLATFORM[platform];
  const wrappedNative = WRAPPED_NATIVE_BY_CHAIN_ID[chainId];
  const nativeDecimals = wrappedNative ? 18 : 9;

  const rows: TokenRow[] = [
    [nativeAssetKey, NATIVE_CONTRACT, nativeDecimals],
    ...TOKEN_ROWS_BY_PLATFORM[platform],
  ];

  if (wrappedNative) {
    rows.push([
      nativeAssetKey,
      wrappedNative.contractAddress,
      nativeDecimals,
      wrappedNative.symbol,
    ]);
  }

  return rows.map(([assetKey, contractAddress, decimals, symbol]) => ({
    ...DEMO_ASSETS[assetKey],
    name: tokenName(assetKey, platform, contractAddress),
    symbol: symbol ?? assetKey,
    platform,
    contractAddress,
    decimals,
    isCurated: !UNCURATED_ASSETS.includes(assetKey),
  }));
};

export const DEMO_TOKENS: DemoToken[] =
  Object.keys(TOKEN_ROWS_BY_PLATFORM).flatMap(buildPlatformTokens);

export const demoTokenKey = (platform: string, contractAddress: string): string =>
  `${platform}:${contractAddress.toLowerCase()}`;

const DEMO_TOKEN_BY_KEY = new Map(
  DEMO_TOKENS.map((token) => [demoTokenKey(token.platform, token.contractAddress), token])
);

const PLATFORM_BY_CHAIN_ID = new Map(
  Object.keys(TOKEN_ROWS_BY_PLATFORM).map((platform) => [CHAINS_MAP_CG[platform], platform])
);

export const findDemoTokenByKey = (tokenKey: string): DemoToken | null =>
  DEMO_TOKEN_BY_KEY.get(tokenKey) ?? null;

export const findDemoToken = (
  chainId: number,
  contractAddress: string | null
): DemoToken | null => {
  const platform = PLATFORM_BY_CHAIN_ID.get(chainId);

  if (!platform) {
    return null;
  }

  return findDemoTokenByKey(demoTokenKey(platform, contractAddress ?? NATIVE_CONTRACT));
};
