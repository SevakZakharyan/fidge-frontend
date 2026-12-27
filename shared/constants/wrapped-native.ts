import { CHAINS_MAP_CG } from "./chains";

/** The token contract that wraps a chain's native token, such as WETH on Ethereum. */
export interface WrappedNativeToken {
  contractAddress: string;
  symbol: string;
}

/** Keyed by chain id. Solana and TON have no such contract. Addresses are lowercase. */
export const WRAPPED_NATIVE_BY_CHAIN_ID: Record<number, WrappedNativeToken> = {
  1: { contractAddress: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2", symbol: "WETH" }, // Ethereum
  10: { contractAddress: "0x4200000000000000000000000000000000000006", symbol: "WETH" }, // Optimism
  56: { contractAddress: "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c", symbol: "WBNB" }, // BNB Smart Chain
  100: { contractAddress: "0xe91d153e0b41518a2ce8dd3d7944fa863463a97d", symbol: "WXDAI" }, // Gnosis
  130: { contractAddress: "0x4200000000000000000000000000000000000006", symbol: "WETH" }, // Unichain
  137: { contractAddress: "0x0d500b1d8e8ef31e21c99d1db9a6444d3adf1270", symbol: "WPOL" }, // Polygon (WPOL / ex-WMATIC)
  146: { contractAddress: "0x039e2fb66102314ce7b64ce5ce3e5183bc94ad38", symbol: "wS" }, // Sonic
  324: { contractAddress: "0x5aea5775959fbc2557cc8789bc1bf90a239d9a91", symbol: "WETH" }, // zkSync Era
  8453: { contractAddress: "0x4200000000000000000000000000000000000006", symbol: "WETH" }, // Base
  42161: { contractAddress: "0x82af49447d8a07e3bd95bd0d56f35241523fbab1", symbol: "WETH" }, // Arbitrum One
  43114: { contractAddress: "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7", symbol: "WAVAX" }, // Avalanche
  59144: { contractAddress: "0xe5d7c2a44ffddf6b295a15c148167daaaf5cf34f", symbol: "WETH" }, // Linea
};

export function wrappedNativeForChainId(
  chainId: number | null | undefined
): WrappedNativeToken | null {
  if (chainId == null) return null;

  return WRAPPED_NATIVE_BY_CHAIN_ID[chainId] ?? null;
}

const COINGECKO_PLATFORM_BY_CHAIN_ID: Record<number, string> = Object.fromEntries(
  Object.entries(CHAINS_MAP_CG).map(([platform, chainId]) => [chainId, platform])
);

export function coingeckoPlatformForChainId(chainId: number | null | undefined): string | null {
  if (chainId == null) return null;

  return COINGECKO_PLATFORM_BY_CHAIN_ID[chainId] ?? null;
}
