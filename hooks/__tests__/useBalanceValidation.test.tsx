// @vitest-environment jsdom
import React from "react";
import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";

import { makeStore } from "@/redux/store";
import { setWalletAssets, type WalletToken } from "@/redux/features/walletSlice";
import { useBalanceValidation } from "@/hooks/useBalanceValidation";

const token = (over: Partial<WalletToken>): WalletToken => ({
  tokenAddress: null,
  name: "X",
  symbol: "X",
  logo: "",
  thumbnail: "",
  decimals: 18,
  balance: "0",
  balanceFormatted: "0",
  possibleSpam: false,
  verifiedContract: true,
  nativeToken: false,
  usdPrice: 0,
  usdPrice24hrPercentChange: 0,
  usdPrice24hrUsdChange: 0,
  usdValue: "0",
  usdValue24hrUsdChange: null,
  portfolioPercentage: 0,
  totalSupply: null,
  totalSupplyFormatted: null,
  percentageRelativeToTotalSupply: null,
  chainHexId: "0x1",
  chainLocalId: "ethereum",
  ...over,
});

const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

function run(
  assets: WalletToken[],
  swapFromSelection: { amount: string; chainId?: number | null; contractAddress: string | null },
  quoteDetails: { gasCostInNativeToken?: string } = {}
) {
  const store = makeStore();
  store.dispatch(setWalletAssets(assets));
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result } = renderHook(() => useBalanceValidation({ swapFromSelection, quoteDetails }), {
    wrapper,
  });

  return result;
}

const heldUsdc = token({
  tokenAddress: USDC,
  symbol: "USDC",
  decimals: 6,
  balanceFormatted: "1000",
});
const nativeEth = (balanceFormatted: string) =>
  token({ tokenAddress: null, symbol: "ETH", nativeToken: true, balanceFormatted });

describe("useBalanceValidation", () => {
  it('clears all flags when amount is empty or "0"', () => {
    for (const amount of ["", "0"]) {
      const r = run([heldUsdc], { amount, chainId: 1, contractAddress: USDC });
      expect(r.current.balanceExceeded).toBe(false);
      expect(r.current.insufficientGas).toBe(false);
    }
  });

  it("flags balanceExceeded when the wallet holds none of the sell token", () => {
    const r = run([], { amount: "1", chainId: 1, contractAddress: USDC });
    expect(r.current.balanceExceeded).toBe(true);
    expect(r.current.insufficientGas).toBe(false);
  });

  it("flags balanceExceeded when the amount exceeds the held balance", () => {
    const r = run([heldUsdc, nativeEth("1")], {
      amount: "2000",
      chainId: 1,
      contractAddress: USDC,
    });
    expect(r.current.balanceExceeded).toBe(true);
  });

  it("passes when balance covers the amount and gas is sufficient", () => {
    const r = run(
      [heldUsdc, nativeEth("1")],
      { amount: "500", chainId: 1, contractAddress: USDC },
      { gasCostInNativeToken: "10000000000000000" } // 0.01 ETH; native balance 1 ETH is plenty
    );
    expect(r.current.balanceExceeded).toBe(false);
    expect(r.current.insufficientGas).toBe(false);
  });

  it("flags insufficientGas when the native balance cannot cover the gas cost", () => {
    const r = run(
      [heldUsdc, nativeEth("0.001")], // 0.001 ETH < 0.01 ETH gas
      { amount: "500", chainId: 1, contractAddress: USDC },
      { gasCostInNativeToken: "10000000000000000" }
    );
    expect(r.current.balanceExceeded).toBe(false);
    expect(r.current.insufficientGas).toBe(true);
  });

  it("for a NATIVE sell, gas is checked against the balance REMAINING after the swap amount", () => {
    // Selling 0.995 ETH out of 1 ETH leaves 0.005, which is < 0.01 gas -> insufficient.
    const r = run(
      [nativeEth("1")],
      { amount: "0.995", chainId: 1, contractAddress: "native" },
      { gasCostInNativeToken: "10000000000000000" }
    );
    expect(r.current.balanceExceeded).toBe(false);
    expect(r.current.insufficientGas).toBe(true);
  });

  it("for a NATIVE sell, passes when the remainder still covers gas", () => {
    const r = run(
      [nativeEth("1")],
      { amount: "0.5", chainId: 1, contractAddress: "native" }, // 0.5 left, > 0.01 gas
      { gasCostInNativeToken: "10000000000000000" }
    );
    expect(r.current.insufficientGas).toBe(false);
  });

  it("treats a missing gas cost as sufficient gas", () => {
    const r = run(
      [heldUsdc, nativeEth("0")],
      { amount: "10", chainId: 1, contractAddress: USDC },
      {}
    );
    expect(r.current.insufficientGas).toBe(false);
  });

  it("defaults an absent chainId to Ethereum (chain 1) for asset matching", () => {
    const r = run([heldUsdc, nativeEth("1")], {
      amount: "10",
      chainId: null,
      contractAddress: USDC,
    });
    expect(r.current.balanceExceeded).toBe(false);
  });

  it("does NOT reserve the Solana rent-exempt minimum on EVM (ETH balance == gas cost is enough)", () => {
    // Boundary: 0.01 ETH gas, exactly 0.01 ETH held → sufficient (no off-Solana reserve).
    const r = run(
      [heldUsdc, nativeEth("0.01")],
      { amount: "500", chainId: 1, contractAddress: USDC },
      { gasCostInNativeToken: "10000000000000000" }
    );
    expect(r.current.insufficientGas).toBe(false);
  });
});

describe("useBalanceValidation — Solana rent-exempt reserve", () => {
  const SOL_CHAIN = 501;
  const SOLANA_USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  // 0.00214 SOL network cost, expressed in lamports (raw native units, /1e9).
  const NETWORK_COST_LAMPORTS = "2140000";

  const solUsdc = token({
    chainLocalId: "solana",
    tokenAddress: SOLANA_USDC,
    symbol: "USDC",
    decimals: 6,
    balanceFormatted: "1000",
  });
  const nativeSol = (balanceFormatted: string) =>
    token({
      chainLocalId: "solana",
      tokenAddress: null,
      symbol: "SOL",
      nativeToken: true,
      decimals: 9,
      balanceFormatted,
    });

  it("TOKEN sell (USDC→SOL): SOL == network cost is NOT enough — must also cover the ~0.00089 reserve", () => {
    // 0.00214 SOL held == the network cost exactly. Pre-fix this passed; now it must be blocked
    // because the fee payer must retain the rent-exempt minimum on top.
    const r = run(
      [solUsdc, nativeSol("0.00214")],
      { amount: "1", chainId: SOL_CHAIN, contractAddress: SOLANA_USDC },
      { gasCostInNativeToken: NETWORK_COST_LAMPORTS }
    );
    expect(r.current.balanceExceeded).toBe(false); // holds plenty of USDC
    expect(r.current.insufficientGas).toBe(true);
  });

  it("TOKEN sell (USDC→SOL): SOL >= network cost + reserve passes", () => {
    // 0.00214 + 0.00089088 = 0.00303088; give a hair more.
    const r = run(
      [solUsdc, nativeSol("0.0031")],
      { amount: "1", chainId: SOL_CHAIN, contractAddress: SOLANA_USDC },
      { gasCostInNativeToken: NETWORK_COST_LAMPORTS }
    );
    expect(r.current.insufficientGas).toBe(false);
  });

  it("NATIVE sell (SOL→USDC): reserve is checked against the balance REMAINING after the amount", () => {
    // Sell 1 SOL of 1.003 held → 0.003 left, which is < 0.00214 + 0.00089 → insufficient.
    const r = run(
      [nativeSol("1.003")],
      { amount: "1", chainId: SOL_CHAIN, contractAddress: "native" },
      { gasCostInNativeToken: NETWORK_COST_LAMPORTS }
    );
    expect(r.current.insufficientGas).toBe(true);
  });

  it("NATIVE sell (SOL→USDC): passes when the remainder covers cost + reserve", () => {
    // Sell 1 SOL of 1.01 held → 0.01 left, well above 0.00303088.
    const r = run(
      [nativeSol("1.01")],
      { amount: "1", chainId: SOL_CHAIN, contractAddress: "native" },
      { gasCostInNativeToken: NETWORK_COST_LAMPORTS }
    );
    expect(r.current.insufficientGas).toBe(false);
  });
});
