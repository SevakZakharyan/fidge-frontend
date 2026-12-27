// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, act } from "@testing-library/react";
import { Provider } from "react-redux";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));
// Quote engine is exercised in the hook tests; here we only care about the widget's own wiring.
vi.mock("@/hooks/useSwapQuote", () => ({ useSwapQuote: () => vi.fn() }));
vi.mock("@/hooks/useQuotePolling", () => ({ useQuotePolling: () => {} }));
// Stub the heavy children — their behaviour is covered by their own tests.
vi.mock("@/components/tabs/TradingTab", () => ({
  default: ({ assetKey }: { assetKey: string }) => <div data-testid={`tradingtab-${assetKey}`} />,
}));
vi.mock("@/app/[transactionType]/partials/ReverseAssetsBtn", () => ({
  default: () => <div data-testid="reverse" />,
}));
vi.mock("@/components/tabs/TransactionDetails", () => ({
  default: () => <div data-testid="txdetails" />,
}));

import { makeStore } from "@/redux/store";
import { setAsset } from "@/redux/features/tradeAssetsSlice";
import QuickSwapWidget from "@/components/quick-swap/QuickSwapWidget";

const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

function renderWidget() {
  const store = makeStore();
  const utils = render(
    <Provider store={store}>
      <QuickSwapWidget />
    </Provider>
  );
  const cta = () => utils.container.querySelector(".qsw-cta") as HTMLButtonElement;
  const selectPair = (amount = "1") =>
    act(() => {
      store.dispatch(
        setAsset({
          tabName: "swapFrom",
          logoUrl: null,
          symbol: "ETH",
          contractAddress: "native",
          chainId: 1,
          amount,
        })
      );
      store.dispatch(
        setAsset({
          tabName: "swapTo",
          logoUrl: null,
          symbol: "USDC",
          contractAddress: USDC,
          chainId: 1,
          amount: "",
        })
      );
    });

  return { store, cta, selectPair, ...utils };
}

describe("QuickSwapWidget", () => {
  beforeEach(() => push.mockReset());

  it("reuses the two token pickers, reverse button, and quote summary", () => {
    const { getByTestId } = renderWidget();
    expect(getByTestId("tradingtab-swapFrom")).toBeInTheDocument();
    expect(getByTestId("tradingtab-swapTo")).toBeInTheDocument();
    expect(getByTestId("reverse")).toBeInTheDocument();
    expect(getByTestId("txdetails")).toBeInTheDocument();
  });

  it("disables the Swap CTA until a valid pair + amount is selected", () => {
    const { cta, selectPair } = renderWidget();
    expect(cta().disabled).toBe(true);
    expect(cta().className).toContain("sw-disabled-btn");

    selectPair("1");
    expect(cta().disabled).toBe(false);
    expect(cta().className).not.toContain("sw-disabled-btn");
  });

  it("hands off to /swap with a pre-filled deeplink on Swap click — with NO wallet connected", () => {
    const { cta, selectPair } = renderWidget();
    selectPair("0.05");

    act(() => cta().click());

    expect(push).toHaveBeenCalledTimes(1);
    const href = push.mock.calls[0][0] as string;
    expect(href.startsWith("/swap?")).toBe(true);
    const q = new URLSearchParams(href.split("?")[1]);
    expect(q.get("from")).toBe("native");
    expect(q.get("fromChain")).toBe("1");
    expect(q.get("to")).toBe(USDC);
    expect(q.get("toChain")).toBe("1");
    expect(q.get("amount")).toBe("0.05");
  });

  it("NEVER executes: the CTA only navigates (no wallet/signing dispatched)", () => {
    const { cta, selectPair, store } = renderWidget();
    selectPair("1");
    act(() => cta().click());

    // Navigation happened; the wallet stayed untouched (no connect/sign side-effect).
    expect(push).toHaveBeenCalled();
    expect(store.getState().wallet.walletAddress).toBeFalsy();
  });

  it("a disabled CTA (incomplete pair) does not navigate", () => {
    const { cta } = renderWidget();
    act(() => cta().click());
    expect(push).not.toHaveBeenCalled();
  });
});
