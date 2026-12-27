import { describe, expect, it } from "vitest";

import { SOLANA_CHAIN_ID } from "@/shared";
import { buildNativeCrossChainFlow, FlowSelection } from "../native-crosschain-flow";

const ETHEREUM = 1;
const BSC = 56;
const POLYGON = 137;

const CHAIN_LOGOS: Record<number, string> = {
  [ETHEREUM]: "https://cdn/eth-chain.svg",
  [BSC]: "https://cdn/bsc-chain.svg",
  [POLYGON]: "https://cdn/polygon-chain.svg",
};
const CHAIN_NAMES: Record<number, string> = {
  [ETHEREUM]: "Ethereum",
  [BSC]: "BNB Smart Chain",
  [POLYGON]: "Polygon",
};

const chainLogoByChainId = (id: number | null | undefined) =>
  id != null ? (CHAIN_LOGOS[id] ?? null) : null;
const chainNameByChainId = (id: number | null | undefined) =>
  id != null ? (CHAIN_NAMES[id] ?? null) : null;

function build(swapFrom: FlowSelection, swapTo: FlowSelection) {
  return buildNativeCrossChainFlow({ swapFrom, swapTo, chainLogoByChainId, chainNameByChainId });
}

const nativeEth: FlowSelection = {
  contractAddress: "native",
  chainId: ETHEREUM,
  symbol: "ETH",
  logoUrl: "https://cdn/eth.svg",
};
const nativeBnb: FlowSelection = {
  contractAddress: "native",
  chainId: BSC,
  symbol: "BNB",
  logoUrl: "https://cdn/bnb.svg",
};
const usdcPolygon: FlowSelection = {
  contractAddress: "0x2791...usdc",
  chainId: POLYGON,
  symbol: "USDC",
  logoUrl: "https://cdn/usdc.svg",
};
const usdcEth: FlowSelection = {
  contractAddress: "0xA0b8...usdc",
  chainId: ETHEREUM,
  symbol: "USDC",
  logoUrl: "https://cdn/usdc.svg",
};

describe("buildNativeCrossChainFlow — renders the three nodes for a native EVM cross-chain sell", () => {
  it("native ETH (source) → USDC on Polygon: ETH → WETH → USDC, wrapped is the SOURCE wrapped native", () => {
    const flow = build(nativeEth, usdcPolygon);

    expect(flow).not.toBeNull();
    if (!flow) return;

    // Node 1 — source native
    expect(flow.source.kind).toBe("native");
    expect(flow.source.symbol).toBe("ETH");
    expect(flow.source.logoUrl).toBe("https://cdn/eth.svg");
    expect(flow.source.chainId).toBe(ETHEREUM);
    expect(flow.source.chainLogoUrl).toBe("https://cdn/eth-chain.svg");

    // Node 2 — wrapped intermediate (SOURCE chain's wrapped native, NOT the destination's)
    expect(flow.wrapped.kind).toBe("wrapped");
    expect(flow.wrapped.symbol).toBe("WETH");
    expect(flow.wrapped.symbol).not.toBe("WPOL");
    expect(flow.wrapped.chainId).toBe(ETHEREUM);
    // shares the native's icon
    expect(flow.wrapped.logoUrl).toBe("https://cdn/eth.svg");

    // Node 3 — destination token + destination-chain indicator
    expect(flow.destination.kind).toBe("destination");
    expect(flow.destination.symbol).toBe("USDC");
    expect(flow.destination.chainId).toBe(POLYGON);
    expect(flow.destination.chainLogoUrl).toBe("https://cdn/polygon-chain.svg");
    expect(flow.destinationChainName).toBe("Polygon");
  });

  it("native BNB (source) → USDC on Ethereum: BNB → WBNB → USDC (wrapped is WBNB, not WETH)", () => {
    const flow = build(nativeBnb, usdcEth);

    expect(flow).not.toBeNull();
    if (!flow) return;

    expect(flow.source.symbol).toBe("BNB");
    expect(flow.wrapped.symbol).toBe("WBNB");
    expect(flow.wrapped.symbol).not.toBe("WETH");
    expect(flow.wrapped.chainId).toBe(BSC);
    expect(flow.destination.symbol).toBe("USDC");
    expect(flow.destination.chainId).toBe(ETHEREUM);
    expect(flow.destinationChainName).toBe("Ethereum");
  });
});

describe("buildNativeCrossChainFlow — returns null (does not render) for everything else", () => {
  it("same-chain swap (ETH → USDC on Ethereum): null", () => {
    expect(build(nativeEth, usdcEth)).toBeNull();
  });

  it("non-native (already-wrapped) cross-chain sell: null", () => {
    const wethEth: FlowSelection = {
      contractAddress: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
      chainId: ETHEREUM,
      symbol: "WETH",
      logoUrl: "https://cdn/weth.svg",
    };
    expect(build(wethEth, usdcPolygon)).toBeNull();
  });

  it("Solana native source cross-chain: null (SVM uses a different mechanism)", () => {
    const nativeSol: FlowSelection = {
      contractAddress: "native",
      chainId: SOLANA_CHAIN_ID,
      symbol: "SOL",
      logoUrl: "https://cdn/sol.svg",
    };
    expect(build(nativeSol, usdcEth)).toBeNull();
  });

  it("incomplete pair (no destination token selected): null", () => {
    const empty: FlowSelection = {
      contractAddress: null,
      chainId: null,
      symbol: null,
      logoUrl: null,
    };
    expect(build(nativeEth, empty)).toBeNull();
  });

  it("source chain with no known wrapped-native mapping (Fantom): null", () => {
    const nativeFtm: FlowSelection = {
      contractAddress: "native",
      chainId: 250,
      symbol: "FTM",
      logoUrl: "https://cdn/ftm.svg",
    };
    expect(build(nativeFtm, usdcPolygon)).toBeNull();
  });
});
