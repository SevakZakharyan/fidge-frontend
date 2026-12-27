// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}));

import SwapGuide from "@/components/guide/SwapGuide";
import TokenModalGuide from "@/components/guide/TokenModalGuide";
import { setTokenPickerOpen } from "@/redux/features/swapTourSlice";
import { setAsset } from "@/redux/features/tradeAssetsSlice";
import { useAppSelector } from "@/redux/hooks";
import { makeStore } from "@/redux/store";

const stepTitle = (id: string) => screen.queryByText(`swapGuide.steps.${id}.title`);
const goNext = () => fireEvent.click(document.querySelector(".guide-btn-next")!);

/** Like the real page, the picker and its tips are only mounted while it is open. */
const SwapPage = () => {
  const isTokenPickerOpen = useAppSelector((state) => state.swapTour.isTokenPickerOpen);

  return (
    <>
      <SwapGuide />
      {isTokenPickerOpen && <TokenModalGuide />}
    </>
  );
};

const renderTour = () => {
  const store = makeStore();
  render(<SwapPage />, {
    wrapper: ({ children }) => (
      <Provider store={store}>
        <div data-tour="swap-from-token" />
        {children}
      </Provider>
    ),
  });
  act(() => vi.advanceTimersByTime(700));

  return store;
};

describe("SwapGuide", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts on the first visit only", () => {
    renderTour();
    expect(stepTitle("welcome")).toBeInTheDocument();

    fireEvent.click(screen.getByText("swapGuide.skipTour"));

    expect(stepTitle("welcome")).toBeNull();
    expect(localStorage.getItem("fidge_swap_tour_v1")).toBe("1");
  });

  it("shows its tips in a token picker that opens during a token step, then moves on", () => {
    const store = renderTour();
    goNext();
    goNext();
    goNext();
    expect(stepTitle("sellToken")).toBeInTheDocument();

    act(() => {
      store.dispatch(setTokenPickerOpen(true));
    });
    expect(screen.getByText("swapGuide.tokenModal.steps.filterNetwork.title")).toBeInTheDocument();

    act(() => {
      store.dispatch(
        setAsset({
          tabName: "swapFrom",
          logoUrl: "",
          symbol: "ETH",
          contractAddress: "native",
          chainId: 1,
          amount: "",
        })
      );
      store.dispatch(setTokenPickerOpen(false));
    });
    act(() => vi.advanceTimersByTime(400));

    expect(stepTitle("amount")).toBeInTheDocument();
  });

  it("can be followed with the keyboard", () => {
    renderTour();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(stepTitle("network")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(stepTitle("welcome")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(stepTitle("welcome")).toBeNull();
  });
});
