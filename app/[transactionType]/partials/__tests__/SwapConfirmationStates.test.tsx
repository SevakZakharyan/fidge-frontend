// @vitest-environment jsdom
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { vi } from "vitest";

vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));
vi.mock("next/image", () => ({
  default: (p: Record<string, unknown>) => React.createElement("img", p),
}));

import { makeStore } from "@/redux/store";
import { setAsset } from "@/redux/features/tradeAssetsSlice";
import { setLoading } from "@/redux/features/confirmedSwapSlice";
import type { SwapState } from "@/redux/features/confirmedSwapSlice";
import SwapConfirmationStates from "@/app/[transactionType]/partials/SwapConfirmationStates";

function renderStates(state: NonNullable<SwapState["state"]>, message = "", withPair = false) {
  const store = makeStore();
  store.dispatch(setLoading()); // put confirmedSwap into a non-null state so reset is observable
  if (withPair) {
    store.dispatch(
      setAsset({
        tabName: "swapFrom",
        logoUrl: "a.svg",
        symbol: "ETH",
        contractAddress: "native",
        chainId: 1,
        amount: "1",
      })
    );
    store.dispatch(
      setAsset({
        tabName: "swapTo",
        logoUrl: "b.svg",
        symbol: "USDC",
        contractAddress: "0x",
        chainId: 1,
        amount: "3000",
      })
    );
  }
  const utils = render(
    <Provider store={store}>
      <SwapConfirmationStates state={state} message={message} />
    </Provider>
  );

  return { store, ...utils };
}

describe("SwapConfirmationStates", () => {
  it("loading: shows the loading status and a Cancel button", () => {
    renderStates("loading");
    expect(screen.getByText("SwapConfirmation.status.loading")).toBeInTheDocument();
    expect(screen.getByText("Cancel")).toBeInTheDocument();
  });

  it("requested: shows the custom message when present, else the processing status", () => {
    renderStates("requested", "Waiting for approval…");
    expect(screen.getByText("Waiting for approval…")).toBeInTheDocument();

    renderStates("requested", "");
    expect(screen.getByText("SwapConfirmation.status.processing")).toBeInTheDocument();
  });

  it('success: shows the submitted status and a "got it" button', () => {
    renderStates("success");
    expect(screen.getByText("SwapConfirmation.status.submitted")).toBeInTheDocument();
    expect(screen.getByText("gotIt")).toBeInTheDocument();
  });

  it("error: shows the message when present, else the generic error status", () => {
    renderStates("error", "Reverted: slippage");
    expect(screen.getByText("Reverted: slippage")).toBeInTheDocument();
    expect(screen.getByText("Close")).toBeInTheDocument();

    renderStates("error", "");
    expect(screen.getByText("SwapConfirmation.status.error")).toBeInTheDocument();
  });

  it("renders the from→to pair when both selections have logo + symbol", () => {
    renderStates("success", "", true);
    expect(screen.getByText(/ETH/)).toBeInTheDocument();
    expect(screen.getByText(/USDC/)).toBeInTheDocument();
  });

  it("the dismiss button resets confirmedSwap back to the default (null) state", () => {
    const { store } = renderStates("success");
    expect(store.getState().confirmedSwap.state).toBe("loading");
    fireEvent.click(screen.getByText("gotIt"));
    expect(store.getState().confirmedSwap.state).toBeNull();
  });
});
