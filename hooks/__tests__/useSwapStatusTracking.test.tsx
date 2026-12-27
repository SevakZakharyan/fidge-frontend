// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";

import { makeStore } from "@/redux/store";
import { addTrackedSwap, type AddTrackedSwapPayload } from "@/redux/features/swapTrackerSlice";
import { SWAP_STATUS_POLL_SLOW_MS } from "@/utils/swap-tracker-view";
import useSwapStatusTracking from "@/hooks/useSwapStatusTracking";

// submittedAt tracks the hook's own clock (Date.now()) so the on-mount TTL prune never treats a
// freshly-seeded swap as ancient — evaluated inside the test after fake timers are installed.
const payload = (over: Partial<AddTrackedSwapPayload> = {}): AddTrackedSwapPayload => ({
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

function fetchReturning(handler: () => { ok: boolean; body: unknown }) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
    const r = handler();

    return { ok: r.ok, status: r.ok ? 200 : 429, json: async () => r.body } as Response;
  });
}

function render(seed: (store: ReturnType<typeof makeStore>) => void) {
  const store = makeStore();
  seed(store);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  renderHook(() => useSwapStatusTracking(), { wrapper });

  return store;
}

describe("useSwapStatusTracking", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const flush = () => vi.advanceTimersByTimeAsync(0);

  it("does not poll when there are no pending swaps", async () => {
    const spy = fetchReturning(() => ({ ok: true, body: { statuses: [] } }));
    render(() => {}); // empty tracker
    await flush();
    expect(spy).not.toHaveBeenCalled();
  });

  it("polls immediately for a pending swap and applies a terminal (completed) update", async () => {
    const spy = fetchReturning(() => ({
      ok: true,
      body: { statuses: [{ swapIntentId: "s1", status: "completed" }] },
    }));
    const store = render((s) => s.dispatch(addTrackedSwap(payload())));

    await flush();

    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0][0])).toContain("/transaction/swap-status?ids=s1");
    expect(store.getState().swapTracker.swaps.s1.status).toBe("completed");
  });

  it("re-attaches to a rehydrated pending swap (survives-refresh path)", async () => {
    // Simulates a page load where the persisted store already holds a pending swap.
    const spy = fetchReturning(() => ({
      ok: true,
      body: {
        statuses: [{ swapIntentId: "rehydrated", status: "refunded", refundReason: "expired" }],
      },
    }));
    const store = render((s) =>
      s.dispatch(addTrackedSwap(payload({ swapIntentId: "rehydrated" })))
    );

    await flush();

    expect(spy).toHaveBeenCalled();
    expect(store.getState().swapTracker.swaps.rehydrated.status).toBe("refunded");
    expect(store.getState().swapTracker.swaps.rehydrated.refundReason).toBe("expired");
  });

  it("on a 429 it keeps the swap pending and backs off to the slow cadence before retrying", async () => {
    let calls = 0;
    const spy = fetchReturning(() => {
      calls++;

      return { ok: false, body: {} }; // 429
    });
    const store = render((s) => s.dispatch(addTrackedSwap(payload())));

    await flush(); // immediate poll #1 (429)
    expect(store.getState().swapTracker.swaps.s1.status).toBe("pending");
    expect(calls).toBe(1);

    // Nothing fires before the slow backoff window elapses...
    await vi.advanceTimersByTimeAsync(SWAP_STATUS_POLL_SLOW_MS - 1);
    expect(calls).toBe(1);
    // ...then the next poll fires on the slow cadence.
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toBe(2);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("stops polling once the swap is terminal (no further requests)", async () => {
    const spy = fetchReturning(() => ({
      ok: true,
      body: { statuses: [{ swapIntentId: "s1", status: "completed" }] },
    }));
    render((s) => s.dispatch(addTrackedSwap(payload())));

    await flush(); // poll #1 resolves it to completed -> pendingIds becomes empty
    const callsAfterResolve = spy.mock.calls.length;

    await vi.advanceTimersByTimeAsync(SWAP_STATUS_POLL_SLOW_MS * 2);
    expect(spy.mock.calls.length).toBe(callsAfterResolve);
  });
});
