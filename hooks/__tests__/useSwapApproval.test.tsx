// @vitest-environment jsdom
import React from "react";
import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";

import { makeStore } from "@/redux/store";
import { setAsset } from "@/redux/features/tradeAssetsSlice";
import { setWalletAddress } from "@/redux/features/walletSlice";
import { setMaxImpactReached } from "@/redux/features/swapQuoteDetailsSlice";
import { setCrossChainReceiverAddress } from "@/redux/features/tradeSwapSettingsSlice";
import useSwapApproval from "@/hooks/useSwapApproval";

const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const SOL_ADDR = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/** Seed a quoted pair: swapTo.amount is what marks "a quote arrived". */
function pair(
  store: ReturnType<typeof makeStore>,
  from: { chainId: number; contract: string },
  to: { chainId: number; contract: string },
  toAmount = "3000"
) {
  store.dispatch(
    setAsset({
      tabName: "swapFrom",
      logoUrl: null,
      symbol: "F",
      contractAddress: from.contract,
      chainId: from.chainId,
      amount: "1",
    })
  );
  store.dispatch(
    setAsset({
      tabName: "swapTo",
      logoUrl: null,
      symbol: "T",
      contractAddress: to.contract,
      chainId: to.chainId,
      amount: toAmount,
    })
  );
}

function run(seed: (s: ReturnType<typeof makeStore>) => void) {
  const store = makeStore();
  seed(store);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );

  return renderHook(() => useSwapApproval(), { wrapper }).result;
}

const connectEvm = (s: ReturnType<typeof makeStore>) =>
  s.dispatch(setWalletAddress({ walletAddress: "0xU", provider: "MetaMask", chainType: "evm" }));

describe("useSwapApproval", () => {
  it("is false with no wallet connected (even with a full quote)", () => {
    expect(
      run((s) => pair(s, { chainId: 1, contract: "native" }, { chainId: 1, contract: USDC }))
        .current
    ).toBe(false);
  });

  it("is false when connected but no quote (swapTo amount empty)", () => {
    expect(
      run((s) => {
        connectEvm(s);
        pair(s, { chainId: 1, contract: "native" }, { chainId: 1, contract: USDC }, "");
      }).current
    ).toBe(false);
  });

  it("is true for a connected same-chain EVM swap with a quote", () => {
    expect(
      run((s) => {
        connectEvm(s);
        pair(s, { chainId: 1, contract: "native" }, { chainId: 1, contract: USDC });
      }).current
    ).toBe(true);
  });

  it("is false when the max price impact has been reached", () => {
    expect(
      run((s) => {
        connectEvm(s);
        pair(s, { chainId: 1, contract: "native" }, { chainId: 1, contract: USDC });
        s.dispatch(setMaxImpactReached({ maxImpactReached: true }));
      }).current
    ).toBe(false);
  });

  it("EVM→Solana cross-chain needs a valid receiver: false without, true with", () => {
    const withoutReceiver = run((s) => {
      connectEvm(s);
      pair(s, { chainId: 1, contract: "native" }, { chainId: 501, contract: USDC });
    });
    expect(withoutReceiver.current).toBe(false);

    const withReceiver = run((s) => {
      connectEvm(s);
      pair(s, { chainId: 1, contract: "native" }, { chainId: 501, contract: USDC });
      s.dispatch(setCrossChainReceiverAddress(SOL_ADDR));
    });
    expect(withReceiver.current).toBe(true);
  });

  it("a Solana-source swap requires a Solana signer", () => {
    // Connected with an EVM wallet only → no Solana signer → not swappable.
    const evmOnly = run((s) => {
      connectEvm(s);
      pair(s, { chainId: 501, contract: "native" }, { chainId: 501, contract: USDC });
    });
    expect(evmOnly.current).toBe(false);

    // Active chain type Solana → has a signer.
    const withSolana = run((s) => {
      s.dispatch(
        setWalletAddress({
          walletAddress: SOL_ADDR,
          provider: "WalletConnect",
          chainType: "solana",
        })
      );
      pair(s, { chainId: 501, contract: "native" }, { chainId: 501, contract: USDC });
    });
    expect(withSolana.current).toBe(true);
  });
});
