import { describe, expect, it } from "vitest";

import { SOLANA_CHAIN_ID, TON_CHAIN_ID } from "../chains";
import {
  coingeckoPlatformForChainId,
  wrappedNativeForChainId,
  WRAPPED_NATIVE_BY_CHAIN_ID,
} from "../wrapped-native";

const EVM_ADDRESS_RE = /^0x[0-9a-f]{40}$/;

describe("wrappedNativeForChainId", () => {
  it.each([
    [1, "WETH", "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2"], // Ethereum
    [10, "WETH", "0x4200000000000000000000000000000000000006"], // Optimism
    [56, "WBNB", "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c"], // BSC
    [137, "WPOL", "0x0d500b1d8e8ef31e21c99d1db9a6444d3adf1270"], // Polygon
    [8453, "WETH", "0x4200000000000000000000000000000000000006"], // Base
    [42161, "WETH", "0x82af49447d8a07e3bd95bd0d56f35241523fbab1"], // Arbitrum
    [43114, "WAVAX", "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"], // Avalanche
  ])("maps chain %i to %s at the canonical address", (chainId, symbol, address) => {
    const wrapped = wrappedNativeForChainId(chainId);

    expect(wrapped).not.toBeNull();
    expect(wrapped?.symbol).toBe(symbol);
    expect(wrapped?.contractAddress).toBe(address);
  });

  it("returns null for non-EVM chains (Solana, TON) and unmapped chains", () => {
    expect(wrappedNativeForChainId(SOLANA_CHAIN_ID)).toBeNull();
    expect(wrappedNativeForChainId(TON_CHAIN_ID)).toBeNull();
    expect(wrappedNativeForChainId(999999)).toBeNull();
  });

  it("returns null for nullish chain ids", () => {
    expect(wrappedNativeForChainId(null)).toBeNull();
    expect(wrappedNativeForChainId(undefined)).toBeNull();
  });

  it("stores every wrapped address as lowercase 0x-prefixed EVM addresses", () => {
    for (const { contractAddress } of Object.values(WRAPPED_NATIVE_BY_CHAIN_ID)) {
      expect(contractAddress).toMatch(EVM_ADDRESS_RE);
    }
  });
});

describe("coingeckoPlatformForChainId", () => {
  it.each([
    [1, "ethereum"],
    [56, "binance-smart-chain"],
    [137, "polygon-pos"],
    [42161, "arbitrum-one"],
    [43114, "avalanche"],
  ])("maps chain %i to CoinGecko platform %s", (chainId, platform) => {
    expect(coingeckoPlatformForChainId(chainId)).toBe(platform);
  });

  it("returns null for unknown / nullish chain ids", () => {
    expect(coingeckoPlatformForChainId(999999)).toBeNull();
    expect(coingeckoPlatformForChainId(null)).toBeNull();
    expect(coingeckoPlatformForChainId(undefined)).toBeNull();
  });

  it("resolves a platform for every chain that has a wrapped-native mapping", () => {
    for (const chainId of Object.keys(WRAPPED_NATIVE_BY_CHAIN_ID)) {
      expect(coingeckoPlatformForChainId(Number(chainId))).not.toBeNull();
    }
  });
});
