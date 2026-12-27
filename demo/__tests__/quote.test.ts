import { describe, expect, it } from "vitest";

import { DEMO_TOKENS } from "@/demo/data/tokens";
import { buildDemoQuote } from "@/demo/quote";

const ETHEREUM = 1;
const ARBITRUM = 42161;
const SOLANA = 501;
const USDC_ETHEREUM = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const USDC_ARBITRUM = "0xaf88d065e77c8cc2239327c5edb3a432268e5831";

const requestQuote = (overrides: Partial<Parameters<typeof buildDemoQuote>[0]> = {}) =>
  buildDemoQuote({
    fromChainId: ETHEREUM,
    toChainId: ETHEREUM,
    swapFromContractAddress: "native",
    swapToContractAddress: USDC_ETHEREUM,
    swapFromAmount: "1",
    maxSlippage: 0,
    autoMaxSlippage: true,
    ...overrides,
  });

const requestValidQuote = (overrides: Parameters<typeof requestQuote>[0] = {}) => {
  const result = requestQuote(overrides);

  if (!result.ok) {
    throw new Error(`Expected a quote, got ${JSON.stringify(result.error)}`);
  }

  return result.quote;
};

describe("buildDemoQuote", () => {
  it("prices the trade from the demo price table, minus the 0.25% fee and price impact", () => {
    const quote = requestValidQuote();

    expect(quote.srcUsdAmount).toBe("3420.50");
    expect(quote.feePercent).toBe(0.25);
    expect(Number(quote.fee)).toBeCloseTo(8.5513, 4);
    expect(Number(quote.destAmount)).toBeGreaterThan(3400);
    expect(Number(quote.destAmount)).toBeLessThan(3420.5 - 8.55);
  });

  it("grows with the input but gives large trades a worse rate", () => {
    const smallTrade = Number(requestValidQuote({ swapFromAmount: "1" }).destAmount);
    const largeTrade = Number(requestValidQuote({ swapFromAmount: "50" }).destAmount);

    expect(largeTrade).toBeGreaterThan(smallTrade);
    expect(largeTrade / 50).toBeLessThan(smallTrade);
  });

  it("never returns more decimals than the bought token has", () => {
    const { destAmount, minimumReceive } = requestValidQuote({ swapFromAmount: "0.123456789" });

    expect(destAmount.split(".")[1]?.length ?? 0).toBeLessThanOrEqual(6);
    expect(minimumReceive.split(".")[1]?.length ?? 0).toBeLessThanOrEqual(6);
  });

  it("uses the custom slippage only when automatic slippage is off", () => {
    const automatic = requestValidQuote({ maxSlippage: 3, autoMaxSlippage: true });
    const custom = requestValidQuote({ maxSlippage: 3, autoMaxSlippage: false });

    expect(automatic.maxSlippagePercent).toBe(0.5);
    expect(custom.maxSlippagePercent).toBe(3);
    expect(Number(custom.minimumReceive)).toBeCloseTo(Number(custom.destAmount) * 0.97, 4);
  });

  it("quotes cross-chain EVM swaps with the wider automatic slippage", () => {
    const quote = requestValidQuote({ toChainId: ARBITRUM, swapToContractAddress: USDC_ARBITRUM });

    expect(quote.maxSlippagePercent).toBe(1);
  });

  it("accepts contract addresses in any letter case", () => {
    expect(
      requestQuote({ swapToContractAddress: USDC_ETHEREUM.toUpperCase().replace("0X", "0x") }).ok
    ).toBe(true);
  });

  it.each([
    [
      "an unknown token",
      { swapToContractAddress: "0x0000000000000000000000000000000000000001" },
      "tokenNotSupported",
    ],
    ["an unknown chain", { fromChainId: 9999 }, "tokenNotSupported"],
    ["a dust amount", { swapFromAmount: "0.00000001" }, "smallAmount"],
    ["an amount beyond the simulated liquidity", { swapFromAmount: "1000" }, "maxImpactReached"],
    [
      "an EVM to Solana route",
      { toChainId: SOLANA, swapToContractAddress: "native" },
      "routeTemporarilyUnavailable",
    ],
    ["a zero amount", { swapFromAmount: "0" }, "quoteEstimationError"],
    ["an empty amount", { swapFromAmount: "" }, "quoteEstimationError"],
    ["a malformed amount", { swapFromAmount: "1.2.3" }, "quoteEstimationError"],
    ["a negative amount", { swapFromAmount: "-1" }, "quoteEstimationError"],
  ])("rejects %s", (_case, overrides, expectedFlag) => {
    expect(requestQuote(overrides)).toEqual({ ok: false, error: { [expectedFlag]: true } });
  });
});

describe("DEMO_TOKENS", () => {
  it("lists every token once per network", () => {
    const keys = DEMO_TOKENS.map(
      (token) => `${token.platform}:${token.contractAddress.toLowerCase()}`
    );

    expect(new Set(keys).size).toBe(keys.length);
  });

  it("names native ETH after its network, so the entries can be told apart", () => {
    const nativeEthNames = DEMO_TOKENS.filter(
      (token) => token.symbol === "ETH" && token.contractAddress === "native"
    ).map((token) => token.name);

    expect(nativeEthNames).toContain("Ethereum");
    expect(nativeEthNames).toContain("Arbitrum ETH");
    expect(new Set(nativeEthNames).size).toBe(nativeEthNames.length);
  });
});
