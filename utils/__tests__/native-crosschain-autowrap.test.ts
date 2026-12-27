import { describe, expect, it } from "vitest";

import {
  SOLANA_CHAIN_ID,
  WRAPPED_NATIVE_BY_CHAIN_ID,
  coingeckoPlatformForChainId,
  wrappedNativeForChainId,
} from "@/shared";
import { autoWrapKey, decideNativeCrossChainAutoWrap } from "../native-crosschain-autowrap";

const ETHEREUM = 1;
const BSC = 56;
const POLYGON = 137;
const AVALANCHE = 43114;
const FANTOM = 250; // EVM chain with no wrapped-native mapping in this app

/** The chain id whose wrapped-native mapping owns `contractAddress` (case-insensitive), or null. */
function sourceChainOfWrappedAddress(contractAddress: string): number | null {
  const target = contractAddress.toLowerCase();
  for (const [chainId, wrapped] of Object.entries(WRAPPED_NATIVE_BY_CHAIN_ID)) {
    if (wrapped.contractAddress.toLowerCase() === target) return Number(chainId);
  }

  return null;
}

describe("decideNativeCrossChainAutoWrap — native-direct is the primary path", () => {
  it("ALLOWS a native cross-chain sell by default (native-direct, no substitution)", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: BSC,
      toChainId: POLYGON,
      fromContractAddress: "native",
    });

    expect(decision.kind).toBe("allow");
  });

  it.each([
    [ETHEREUM, POLYGON],
    [POLYGON, ETHEREUM],
    [AVALANCHE, ETHEREUM],
    [FANTOM, POLYGON], // even a chain with no wrapped mapping is allowed native-direct by default
  ])("allows native-direct for chain %i → %i without the backend flag", (from, to) => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: from,
      toChainId: to,
      fromContractAddress: "native",
    });

    expect(decision.kind).toBe("allow");
  });
});

describe("decideNativeCrossChainAutoWrap — wrapped fallback only when backend flags the route", () => {
  it("substitutes native → wrapped when nativeCrossChainUnsupported (BSC → Polygon)", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: BSC,
      toChainId: POLYGON,
      fromContractAddress: "native",
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("wrap");
    if (decision.kind === "wrap") {
      expect(decision.wrapped.symbol).toBe("WBNB");
      expect(decision.platform).toBe("binance-smart-chain");
    }
  });

  it.each([
    [ETHEREUM, POLYGON, "WETH"],
    [POLYGON, ETHEREUM, "WPOL"],
    [AVALANCHE, ETHEREUM, "WAVAX"],
  ])(
    "substitutes the correct wrapped token for chain %i when flagged unsupported",
    (from, to, symbol) => {
      const decision = decideNativeCrossChainAutoWrap({
        fromChainId: from,
        toChainId: to,
        fromContractAddress: "native",
        nativeCrossChainUnsupported: true,
      });

      expect(decision.kind).toBe("wrap");
      if (decision.kind === "wrap") {
        expect(decision.wrapped.symbol).toBe(symbol);
      }
    }
  );

  it("falls back to block when flagged unsupported on a chain with no wrapped mapping", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: FANTOM,
      toChainId: POLYGON,
      fromContractAddress: "native",
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("block");
  });

  it("falls back to block for a non-EVM source (Solana) flagged unsupported", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: SOLANA_CHAIN_ID,
      toChainId: ETHEREUM,
      fromContractAddress: "native",
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("block");
  });
});

describe("decideNativeCrossChainAutoWrap — wraps the SOURCE native, never the destination (regression)", () => {
  it("native ETH (source=1) → USDC on Polygon (dest=137) substitutes WETH, NOT WPOL", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: ETHEREUM, // source = Ethereum
      toChainId: POLYGON, // destination = Polygon
      fromContractAddress: "native",
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("wrap");
    if (decision.kind !== "wrap") return;

    // The wrapped token is Ethereum's WETH — resolved off the SOURCE chain.
    expect(decision.wrapped.symbol).toBe("WETH");
    expect(decision.platform).toBe(coingeckoPlatformForChainId(ETHEREUM)); // 'ethereum', NOT 'polygon-pos'
    expect(decision.wrapped).toEqual(wrappedNativeForChainId(ETHEREUM));

    // Explicitly: the resolved wrapped token belongs to the SOURCE chain, not the destination.
    expect(sourceChainOfWrappedAddress(decision.wrapped.contractAddress)).toBe(ETHEREUM);
    expect(decision.wrapped).not.toEqual(wrappedNativeForChainId(POLYGON)); // not WPOL
    expect(decision.wrapped.symbol).not.toBe("WPOL");
  });

  it("native BNB (source=56) → USDC on Ethereum (dest=1) substitutes WBNB, NOT WETH", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: BSC, // source = BSC
      toChainId: ETHEREUM, // destination = Ethereum
      fromContractAddress: "native",
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("wrap");
    if (decision.kind !== "wrap") return;

    expect(decision.wrapped.symbol).toBe("WBNB");
    expect(decision.platform).toBe(coingeckoPlatformForChainId(BSC)); // 'binance-smart-chain'
    expect(sourceChainOfWrappedAddress(decision.wrapped.contractAddress)).toBe(BSC);
    expect(decision.wrapped).not.toEqual(wrappedNativeForChainId(ETHEREUM)); // not WETH
    expect(decision.wrapped.symbol).not.toBe("WETH");
  });

  it("native AVAX (source=43114) → USDC on Polygon (dest=137) substitutes WAVAX, NOT WPOL", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: AVALANCHE,
      toChainId: POLYGON,
      fromContractAddress: "native",
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("wrap");
    if (decision.kind !== "wrap") return;

    expect(decision.wrapped.symbol).toBe("WAVAX");
    expect(sourceChainOfWrappedAddress(decision.wrapped.contractAddress)).toBe(AVALANCHE);
    expect(decision.wrapped.symbol).not.toBe("WPOL");
  });
});

describe("decideNativeCrossChainAutoWrap — ignore cases", () => {
  it("ignores same-chain native sells (classic swap untouched)", () => {
    // Same-chain native must be ignored regardless of the flag — it is a classic swap, never wrapped.
    expect(
      decideNativeCrossChainAutoWrap({
        fromChainId: ETHEREUM,
        toChainId: ETHEREUM,
        fromContractAddress: "native",
      }).kind
    ).toBe("ignore");

    expect(
      decideNativeCrossChainAutoWrap({
        fromChainId: ETHEREUM,
        toChainId: ETHEREUM,
        fromContractAddress: "native",
        nativeCrossChainUnsupported: true,
      }).kind
    ).toBe("ignore");
  });

  it("ignores a non-native sell token on a cross-chain pair", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: BSC,
      toChainId: POLYGON,
      fromContractAddress: "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c",
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("ignore");
  });

  it("ignores an incomplete pair (buy token not yet chosen)", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: BSC,
      toChainId: null,
      fromContractAddress: "native",
    });

    expect(decision.kind).toBe("ignore");
  });

  it("respects an Undo: a suppressed native token is not re-wrapped even when flagged", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: BSC,
      toChainId: POLYGON,
      fromContractAddress: "native",
      suppressedKey: autoWrapKey(BSC, "native"),
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("ignore");
  });

  it("still wraps when the suppressed key is for a different token/chain and flagged", () => {
    const decision = decideNativeCrossChainAutoWrap({
      fromChainId: BSC,
      toChainId: POLYGON,
      fromContractAddress: "native",
      suppressedKey: autoWrapKey(ETHEREUM, "native"),
      nativeCrossChainUnsupported: true,
    });

    expect(decision.kind).toBe("wrap");
  });
});

describe("autoWrapKey", () => {
  it("builds a stable, case-insensitive key", () => {
    expect(autoWrapKey(1, "native")).toBe("1:native");
    expect(autoWrapKey(56, "NATIVE")).toBe("56:native");
  });

  it("handles nullish parts without throwing", () => {
    expect(autoWrapKey(null, null)).toBe(":");
    expect(autoWrapKey(undefined, undefined)).toBe(":");
  });
});
