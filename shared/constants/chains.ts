import { ChainDetailsById } from "../types/interfaces/chains.interface";

/** Chains without cross-chain swaps, by CoinGecko id. */
export const UNSUPPORTED_CROSS_SWAP_CHAINS_IDS_CG: Record<string, number> = {
  aurora: 1313161554,
  "klay-token": 8217,
  fantom: 250,
};

/** The app's own id for Solana, which has no EVM chain id. */
export const SOLANA_CHAIN_ID = 501;

/** Stands for "All Networks" in the network filter. */
export const ALL_NETWORKS_LOCAL_ID = "all-networks";

/** The app's own id for TON, which has no EVM chain id. */
export const TON_CHAIN_ID = 607;

/** TON's zero address, which stands for the native token. */
const TON_NATIVE_ZERO_ADDRESS = "EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c";

export const SOLANA_LI_FI_NATIVE_SOL = "11111111111111111111111111111111";

const EVM_NATIVE_TOKEN_SENTINEL = "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee";

const EVM_ZERO_ADDRESS_NATIVE_SENTINEL = "0x0000000000000000000000000000000000000000";

const POLYGON_NATIVE_PRICING_SENTINEL = "0x0000000000000000000000000000000000001010";

const NATIVE_CONTRACT_ADDRESS_SENTINELS = [
  "native",
  EVM_NATIVE_TOKEN_SENTINEL,
  EVM_ZERO_ADDRESS_NATIVE_SENTINEL,
  POLYGON_NATIVE_PRICING_SENTINEL,
  SOLANA_LI_FI_NATIVE_SOL,
  TON_NATIVE_ZERO_ADDRESS,
] as const;

export const NATIVE_CONTRACT_ADDRESS_SENTINEL_SET: ReadonlySet<string> = new Set(
  NATIVE_CONTRACT_ADDRESS_SENTINELS.map((address) => address.toLowerCase())
);

/** Whether a swap goes between Solana and an EVM network. */
export function isEvmSolanaCrossChainSwap(
  fromChainId: number | null | undefined,
  toChainId: number | null | undefined
): boolean {
  if (fromChainId == null || toChainId == null) return false;
  if (fromChainId === toChainId) return false;
  const fromSol = fromChainId === SOLANA_CHAIN_ID;
  const toSol = toChainId === SOLANA_CHAIN_ID;

  return fromSol !== toSol;
}

/** Whether exactly one side is TON. TON swaps only work within TON. */
export function isUnsupportedTonCrossChain(
  fromChainId: number | null | undefined,
  toChainId: number | null | undefined
): boolean {
  if (fromChainId == null || toChainId == null) return false;
  if (fromChainId === toChainId) return false;
  const fromTon = fromChainId === TON_CHAIN_ID;
  const toTon = toChainId === TON_CHAIN_ID;

  return fromTon !== toTon;
}

export const CHAINS_MAP_CG: Record<string, number> = {
  ethereum: 1,
  "optimistic-ethereum": 10,
  "binance-smart-chain": 56,
  xdai: 100,
  unichain: 130,
  "polygon-pos": 137,
  sonic: 146,
  fantom: 250,
  zksync: 324,
  solana: 501,
  linea: 59144,
  "klay-token": 8217,
  base: 8453,
  "arbitrum-one": 42161,
  avalanche: 43114,
  aurora: 1313161554,
  "the-open-network": 607,
};

/** The app's own name for each chain, used in URLs, storage paths and API calls. */
export enum FidgeChainSlug {
  Eth = "eth",
  Solana = "solana",
  Bsc = "bsc",
  Unichain = "unichain",
  Polygon = "polygon",
  Sonic = "sonic",
  Optimism = "optimism",
  Arbitrum = "arbitrum",
  Avalanche = "avalanche",
  Base = "base",
  Linea = "linea",
  Gnosis = "gnosis",
  Zksync = "zksync",
  Klay = "klay",
  Fantom = "fantom",
  Aurora = "aurora",
  Ton = "ton",
}

/** CoinGecko's name for each chain. */
export const COINGECKO_ASSET_PLATFORM_BY_FIDGE_CHAIN: Record<FidgeChainSlug, string> = {
  [FidgeChainSlug.Eth]: "ethereum",
  [FidgeChainSlug.Solana]: "solana",
  [FidgeChainSlug.Bsc]: "binance-smart-chain",
  [FidgeChainSlug.Unichain]: "unichain",
  [FidgeChainSlug.Polygon]: "polygon-pos",
  [FidgeChainSlug.Sonic]: "sonic",
  [FidgeChainSlug.Optimism]: "optimistic-ethereum",
  [FidgeChainSlug.Arbitrum]: "arbitrum-one",
  [FidgeChainSlug.Avalanche]: "avalanche",
  [FidgeChainSlug.Base]: "base",
  [FidgeChainSlug.Linea]: "linea",
  [FidgeChainSlug.Gnosis]: "xdai",
  [FidgeChainSlug.Zksync]: "zksync",
  [FidgeChainSlug.Klay]: "klay-token",
  [FidgeChainSlug.Fantom]: "fantom",
  [FidgeChainSlug.Aurora]: "aurora",
  [FidgeChainSlug.Ton]: "the-open-network",
};

export const NETWORK_TO_CHAIN_HEX: Record<string, string> = {
  // CoinGecko keys
  ethereum: "0x1",
  "optimistic-ethereum": "0xa",
  "binance-smart-chain": "0x38",
  xdai: "0x64",
  unichain: "0x82",
  "polygon-pos": "0x89",
  sonic: "0x92",
  fantom: "0xfa",
  zksync: "0x144",
  linea: "0xe708",
  "klay-token": "0x2019",
  base: "0x2105",
  "arbitrum-one": "0xa4b1",
  avalanche: "0xa86a",
  aurora: "0x4e454152",

  // Alchemy keys
  "eth-mainnet": "0x1",
  "opt-mainnet": "0xa",
  "bnb-mainnet": "0x38",
  "gnosis-mainnet": "0x64",
  "matic-mainnet": "0x89",
  "polygon-mainnet": "0x89",
  "unichain-mainnet": "0x82",
  "sonic-mainnet": "0x92",
  "fantom-mainnet": "0xfa",
  "zksync-mainnet": "0x144",
  "linea-mainnet": "0xe708",
  "base-mainnet": "0x2105",
  "arb-mainnet": "0xa4b1",
  "avax-mainnet": "0xa86a",
};

export const CHAIN_DETAILS_BY_ID: Record<number, ChainDetailsById> = {
  // Ethereum Mainnet
  1: {
    chainId: "0x1",
    chainName: "Ethereum Mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://ethereum-rpc.publicnode.com"],
    blockExplorerUrls: ["https://etherscan.io"],
  },
  // Binance Smart Chain
  56: {
    chainId: "0x38",
    chainName: "Binance Smart Chain",
    nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
    rpcUrls: ["https://bsc-dataseed.binance.org/"],
    blockExplorerUrls: ["https://bscscan.com"],
  },
  // Polygon (Matic)
  137: {
    chainId: "0x89",
    chainName: "Polygon Mainnet",
    nativeCurrency: { name: "MATIC", symbol: "MATIC", decimals: 18 },
    rpcUrls: ["https://polygon-rpc.com/"],
    blockExplorerUrls: ["https://polygonscan.com"],
  },
  // Arbitrum One
  42161: {
    chainId: "0xa4b1",
    chainName: "Arbitrum One",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://arb1.arbitrum.io/rpc"],
    blockExplorerUrls: ["https://arbiscan.io"],
  },
  // Avalanche
  43114: {
    chainId: "0xa86a",
    chainName: "Avalanche C-Chain",
    nativeCurrency: { name: "AVAX", symbol: "AVAX", decimals: 18 },
    rpcUrls: ["https://api.avax.network/ext/bc/C/rpc"],
    blockExplorerUrls: ["https://snowtrace.io"],
  },
  // Optimism
  10: {
    chainId: "0xa",
    chainName: "Optimism",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://mainnet.optimism.io"],
    blockExplorerUrls: ["https://optimistic.etherscan.io"],
  },
  // Base
  8453: {
    chainId: "0x2105",
    chainName: "Base",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://mainnet.base.org"],
    blockExplorerUrls: ["https://basescan.org"],
  },
  // Fantom
  250: {
    chainId: "0xfa",
    chainName: "Fantom Opera",
    nativeCurrency: { name: "FTM", symbol: "FTM", decimals: 18 },
    rpcUrls: ["https://rpc.ftm.tools"],
    blockExplorerUrls: ["https://ftmscan.com"],
  },
  // zkSync Era
  324: {
    chainId: "0x144",
    chainName: "zkSync Era",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://mainnet.era.zksync.io"],
    blockExplorerUrls: ["https://explorer.zksync.io"],
  },
  // Gnosis Chain (xDai)
  100: {
    chainId: "0x64",
    chainName: "Gnosis Chain",
    nativeCurrency: { name: "xDai", symbol: "xDAI", decimals: 18 },
    rpcUrls: ["https://rpc.gnosischain.com"],
    blockExplorerUrls: ["https://gnosisscan.io"],
  },
  // Unichain
  130: {
    chainId: "0x82",
    chainName: "Unichain Mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://mainnet.unichain.org"],
    blockExplorerUrls: ["https://unichain.blockscout.com"],
  },
  // Sonic
  146: {
    chainId: "0x92",
    chainName: "Sonic Mainnet",
    nativeCurrency: { name: "Sonic", symbol: "S", decimals: 18 },
    rpcUrls: ["https://rpc.soniclabs.com"],
    blockExplorerUrls: ["https://sonicscan.org"],
  },
  // Aurora
  1313161554: {
    chainId: "0x4e454152",
    chainName: "Aurora Mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://mainnet.aurora.dev"],
    blockExplorerUrls: ["https://aurorascan.dev"],
  },
  // Linea
  59144: {
    chainId: "0xe708",
    chainName: "Linea Mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://rpc.linea.build"],
    blockExplorerUrls: ["https://lineascan.build"],
  },
  // Kaia (formerly Klaytn)
  8217: {
    chainId: "0x2019",
    chainName: "Kaia Network",
    nativeCurrency: { name: "KAIA", symbol: "KAIA", decimals: 18 },
    rpcUrls: ["https://public-en.node.kaia.io"],
    blockExplorerUrls: ["https://kaiascan.io"],
  },
};

/** Bundled icons for native tokens, for when the wallet API returns none. */
export const NATIVE_TOKEN_APP_ICON_BY_CHAIN_ID: Partial<Record<number, string>> = {
  1: "icons/chains/ether.svg",
  10: "icons/chains/optimism.svg",
  56: "icons/chains/bnb.svg",
  100: "icons/chains/gnosis.svg",
  130: "icons/chains/unichain.svg",
  137: "icons/chains/polygon.svg",
  146: "icons/chains/sonic.svg",
  324: "icons/chains/zkSyncEra.svg",
  501: "icons/chains/solana.svg",
  607: "icons/chains/ton.svg",
  42161: "icons/chains/arbitrum.svg",
  43114: "icons/chains/avalanche.svg",
  59144: "icons/chains/linea.svg",
  8453: "icons/chains/base.svg",
};
