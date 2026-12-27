// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";

import en from "@/messages/en.json";

// Resolve real English copy for the pill so we assert on user-facing labels ("Swap issue" etc.).
vi.mock("next-intl", () => ({
  useTranslations: (ns: string) => (key: string) => {
    const nsObj = (en as Record<string, unknown>)[ns] as Record<string, unknown> | undefined;
    const resolved = key
      .split(".")
      .reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], nsObj);

    return typeof resolved === "string" ? resolved : `${ns}.${key}`;
  },
}));
// The pill mounts the poll hook; stub it so no fetch/timers run during the render test.
vi.mock("@/hooks/useSwapStatusTracking", () => ({ default: () => {} }));
// Avoid next/image runtime specifics — render a plain img.
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => React.createElement("img", props),
}));

import { makeStore } from "@/redux/store";
import {
  addTrackedSwap,
  updateSwapStatus,
  type AddTrackedSwapPayload,
} from "@/redux/features/swapTrackerSlice";
import type { TrackedSwapStatus } from "@/types/swapTracker";
import SwapStatusIndicator from "@/components/SwapStatusIndicator";

const base = (over: Partial<AddTrackedSwapPayload> = {}): AddTrackedSwapPayload => ({
  swapIntentId: "s1",
  kind: "same-chain",
  fromChainId: 1,
  toChainId: 1,
  fromSymbol: "ETH",
  fromLogo: "",
  fromAmount: "1",
  toSymbol: "USDC",
  toLogo: "",
  toAmount: "3000",
  submittedAt: Date.now(),
  ...over,
});

function renderWith(swaps: Array<{ id: string; status: TrackedSwapStatus }>) {
  const store = makeStore();
  swaps.forEach(({ id, status }, i) => {
    store.dispatch(addTrackedSwap(base({ swapIntentId: id, submittedAt: Date.now() - i })));
    if (status !== "pending") {
      store.dispatch(updateSwapStatus({ swapIntentId: id, status, now: Date.now() }));
    }
  });
  const { container } = render(
    <Provider store={store}>
      <SwapStatusIndicator />
    </Provider>
  );

  return container;
}

const countBadge = (container: HTMLElement) => container.querySelector(".ssi-chip__count");

describe("SwapStatusIndicator pill", () => {
  it("renders nothing when there are no tracked swaps", () => {
    const container = renderWith([]);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the "Swapping" chip with no badge for a single pending swap', () => {
    const container = renderWith([{ id: "s1", status: "pending" }]);
    expect(screen.getByText("Swapping")).toBeInTheDocument();
    expect(countBadge(container)).toBeNull();
  });

  it("shows a count badge only when more than one swap matches the chip state", () => {
    const container = renderWith([
      { id: "s1", status: "pending" },
      { id: "s2", status: "pending" },
    ]);
    expect(screen.getByText("Swapping")).toBeInTheDocument();
    expect(countBadge(container)?.textContent).toBe("2");
  });

  it('REGRESSION: [completed, refunded] shows "Swap issue" with NO misleading "2" badge', () => {
    const container = renderWith([
      { id: "done", status: "completed" },
      { id: "refund", status: "refunded" },
    ]);
    // Issue chip wins, but the badge counts only the problem swap (1) -> no badge shown.
    expect(screen.getByText("Swap issue")).toBeInTheDocument();
    expect(countBadge(container)).toBeNull();
  });

  it("counts ONLY the problem swaps when several issues coexist with successes", () => {
    const container = renderWith([
      { id: "ok", status: "completed" },
      { id: "f1", status: "failed" },
      { id: "f2", status: "expired" },
    ]);
    expect(screen.getByText("Swap issue")).toBeInTheDocument();
    expect(countBadge(container)?.textContent).toBe("2"); // f1 + f2, not the completed one
  });

  it("pending dominates a mixed set (shows the swapping chip, counting only pending)", () => {
    const container = renderWith([
      { id: "p1", status: "pending" },
      { id: "d1", status: "completed" },
    ]);
    expect(screen.getByText("Swapping")).toBeInTheDocument();
    expect(countBadge(container)).toBeNull(); // only 1 pending
  });

  it('shows the "Swap complete" chip when everything succeeded', () => {
    renderWith([{ id: "d1", status: "completed" }]);
    expect(screen.getByText("Swap complete")).toBeInTheDocument();
  });
});
