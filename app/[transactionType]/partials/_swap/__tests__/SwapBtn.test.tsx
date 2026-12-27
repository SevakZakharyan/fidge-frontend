// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";

vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));

const approval = vi.hoisted(() => ({ swappable: true }));
vi.mock("@/hooks/useSwapApproval", () => ({ default: () => approval.swappable }));
// Light modal/child stubs.
vi.mock("@/components/modals/ReviewTradeModal", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="review-modal">{children}</div>
  ),
}));
vi.mock("@/app/[transactionType]/partials/_swap/ReviewSwapDetails", () => ({
  default: () => <div data-testid="review-details" />,
}));
vi.mock("@/components/modals/AppDesktopCenteredModal", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="centered-modal">{children}</div>
  ),
}));
vi.mock("@/app/[transactionType]/partials/SwapConfirmationStates", () => ({
  default: ({ state }: { state: string }) => <div data-testid="confirm-states">{state}</div>,
}));

import { makeStore } from "@/redux/store";
import { setLoading } from "@/redux/features/confirmedSwapSlice";
import SwapBtn from "@/app/[transactionType]/partials/_swap/SwapBtn";

function renderBtn(seed?: (s: ReturnType<typeof makeStore>) => void) {
  const store = makeStore();
  seed?.(store);

  return render(
    <Provider store={store}>
      <SwapBtn />
    </Provider>
  );
}

describe("SwapBtn", () => {
  beforeEach(() => {
    approval.swappable = true;
  });

  it("is disabled (sw-disabled-btn) when the swap is not yet approvable", () => {
    approval.swappable = false;
    renderBtn();
    expect(screen.getByRole("button").className).toContain("sw-disabled-btn");
  });

  it("is enabled when swappable", () => {
    renderBtn();
    expect(screen.getByRole("button").className).not.toContain("sw-disabled-btn");
  });

  it("opens the review modal on click", () => {
    renderBtn();
    expect(screen.queryByTestId("review-details")).toBeNull();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByTestId("review-details")).toBeInTheDocument();
  });

  it("surfaces the confirmation-states modal whenever confirmedSwap.state is set", () => {
    renderBtn((s) => s.dispatch(setLoading()));
    expect(screen.getByTestId("confirm-states")).toHaveTextContent("loading");
  });
});
