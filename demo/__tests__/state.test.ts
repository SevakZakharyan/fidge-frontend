// @vitest-environment jsdom
import BigNumber from "bignumber.js";
import { describe, expect, it } from "vitest";

import { findDemoToken, type DemoToken } from "@/demo/data/tokens";
import {
  approveToken,
  canAfford,
  createDemoState,
  hasTokenApproval,
  sendTokens,
  settleDueSwaps,
  submitSwap,
} from "@/demo/state";

const NOW = 1_800_000_000_000;
const NO_COST = new BigNumber(0);
const ETH_KEY = "ethereum:native";
const USDC_KEY = "ethereum:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

const getToken = (chainId: number, contractAddress: string): DemoToken => {
  const token = findDemoToken(chainId, contractAddress);

  if (!token) {
    throw new Error(`Missing demo token ${contractAddress}`);
  }

  return token;
};

const eth = getToken(1, "native");
const usdc = getToken(1, "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48");
const arbitrumEth = getToken(42161, "native");

const submitEthToUsdc = (networkCost = new BigNumber("0.001")) =>
  submitSwap(createDemoState(NOW), {
    swapIntentId: "swap-1",
    hash: "0xhash",
    fromToken: eth,
    toToken: usdc,
    fromAmount: "1",
    toAmount: "3400",
    networkCost,
    now: NOW,
  });

describe("demo swaps", () => {
  it("takes the sold amount and network cost right away, and credits nothing yet", () => {
    const state = submitEthToUsdc();

    expect(state.balances[ETH_KEY]).toBe("1.4805");
    expect(state.balances[USDC_KEY]).toBe("4250.75");
    expect(state.swaps["swap-1"].settled).toBe(false);
  });

  it("credits the bought amount and records the activity once settled", () => {
    const state = settleDueSwaps(submitEthToUsdc(), NOW + 5_000);

    expect(state.balances[USDC_KEY]).toBe("7650.75");
    expect(state.activity[0]).toMatchObject({ kind: "swap", hash: "0xhash" });
  });

  it("does not settle early, and never credits the same swap twice", () => {
    const pending = submitEthToUsdc();
    const settled = settleDueSwaps(pending, NOW + 5_000);

    expect(settleDueSwaps(pending, NOW + 4_999)).toBe(pending);
    expect(settleDueSwaps(settled, NOW + 60_000)).toBe(settled);
  });

  it("keeps cross-chain swaps pending for longer", () => {
    const crossChain = submitSwap(createDemoState(NOW), {
      swapIntentId: "swap-2",
      hash: "0xhash",
      fromToken: usdc,
      toToken: arbitrumEth,
      fromAmount: "100",
      toAmount: "0.029",
      networkCost: NO_COST,
      now: NOW,
    });

    expect(settleDueSwaps(crossChain, NOW + 5_000).swaps["swap-2"].settled).toBe(false);
    expect(settleDueSwaps(crossChain, NOW + 18_000).swaps["swap-2"].settled).toBe(true);
  });
});

describe("canAfford", () => {
  const state = createDemoState(NOW);

  it("accepts a balance that covers the amount and network cost", () => {
    expect(canAfford(state, usdc, "4250.75", new BigNumber("0.001"))).toBe(true);
  });

  it("counts the network cost against the native coin being sold", () => {
    expect(canAfford(state, eth, "2.4815", NO_COST)).toBe(true);
    expect(canAfford(state, eth, "2.4815", new BigNumber("0.001"))).toBe(false);
  });

  it("rejects more than the balance, and tokens the wallet does not hold", () => {
    expect(canAfford(state, usdc, "4250.76", NO_COST)).toBe(false);
    expect(
      canAfford(state, getToken(1, "0x6982508145454ce325ddbe47a25d4ec3d2311933"), "1", NO_COST)
    ).toBe(false);
  });
});

describe("demo transfers and approvals", () => {
  it("takes the sent amount and records the transfer", () => {
    const state = sendTokens(createDemoState(NOW), {
      hash: "0xsend",
      token: usdc,
      amount: "250.75",
      now: NOW,
    });

    expect(state.balances[USDC_KEY]).toBe("4000");
    expect(Number(state.balances[ETH_KEY])).toBeLessThan(2.4815);
    expect(state.activity[0]).toMatchObject({ kind: "send", hash: "0xsend" });
  });

  it("remembers an approval for that token only", () => {
    const state = approveToken(createDemoState(NOW), usdc);

    expect(hasTokenApproval(state, usdc)).toBe(true);
    expect(hasTokenApproval(state, eth)).toBe(false);
  });
});
