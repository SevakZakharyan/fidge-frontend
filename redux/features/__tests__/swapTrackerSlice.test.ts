import { describe, it, expect } from "vitest";
import expireReducer from "redux-persist-expire";

import swapTrackerReducer, {
  addTrackedSwap,
  updateSwapStatus,
  dismissSwap,
  clearTerminalSwaps,
  pruneSwaps,
  initialState,
  type AddTrackedSwapPayload,
} from "../swapTrackerSlice";
import type { SwapTrackerState, TrackedSwap } from "@/types/swapTracker";
import { adaptSwapStatusResponse } from "@/utils/swap-status-adapter";
import {
  selectPendingIds,
  SWAP_TRACKER_TTL_MS,
  SWAP_TRACKER_TERMINAL_GRACE_MS,
} from "@/utils/swap-tracker-view";

const T0 = 1_700_000_000_000;

const addPayload = (overrides: Partial<AddTrackedSwapPayload> = {}): AddTrackedSwapPayload => ({
  swapIntentId: "intent-1",
  externalId: "0xhash1",
  kind: "same-chain",
  fromChainId: 1,
  toChainId: 1,
  fromSymbol: "USDC",
  fromLogo: "/a.svg",
  fromAmount: "100",
  toSymbol: "ETH",
  toLogo: "/b.svg",
  toAmount: "0.03",
  submittedAt: T0,
  ...overrides,
});

const stateWith = (...swaps: TrackedSwap[]): SwapTrackerState => ({
  swaps: Object.fromEntries(swaps.map((s) => [s.swapIntentId, s])),
});

describe("swapTrackerSlice — add / update / dismiss", () => {
  it("adds a submitted swap as pending, defaulting updatedAt to submittedAt", () => {
    const state = swapTrackerReducer(initialState, addTrackedSwap(addPayload()));
    const swap = state.swaps["intent-1"];

    expect(swap.status).toBe("pending");
    expect(swap.updatedAt).toBe(T0);
    expect(swap.externalId).toBe("0xhash1");
  });

  it("is idempotent by swapIntentId (re-add overwrites, not duplicates)", () => {
    let state = swapTrackerReducer(initialState, addTrackedSwap(addPayload()));
    state = swapTrackerReducer(state, addTrackedSwap(addPayload({ toAmount: "0.05" })));

    expect(Object.keys(state.swaps)).toHaveLength(1);
    expect(state.swaps["intent-1"].toAmount).toBe("0.05");
  });

  it("updateSwapStatus transitions pending → terminal and stamps updatedAt + extras", () => {
    let state = swapTrackerReducer(
      initialState,
      addTrackedSwap(addPayload({ kind: "cross-chain", toChainId: 137 }))
    );
    state = swapTrackerReducer(
      state,
      updateSwapStatus({
        swapIntentId: "intent-1",
        status: "completed",
        now: T0 + 5000,
        fillTxHash: "0xfill",
        orderStatus: "executed",
      })
    );

    expect(state.swaps["intent-1"].status).toBe("completed");
    expect(state.swaps["intent-1"].updatedAt).toBe(T0 + 5000);
    expect(state.swaps["intent-1"].fillTxHash).toBe("0xfill");
    expect(state.swaps["intent-1"].orderStatus).toBe("executed");
  });

  it("updateSwapStatus is a no-op for an untracked id", () => {
    const state = swapTrackerReducer(
      initialState,
      updateSwapStatus({ swapIntentId: "ghost", status: "completed", now: T0 })
    );
    expect(state.swaps).toEqual({});
  });

  it("dismissSwap removes a single entry", () => {
    let state = swapTrackerReducer(initialState, addTrackedSwap(addPayload()));
    state = swapTrackerReducer(state, dismissSwap({ swapIntentId: "intent-1" }));
    expect(state.swaps["intent-1"]).toBeUndefined();
  });
});

describe("swapTrackerSlice — multiple concurrent swaps", () => {
  it("tracks several swaps independently and clears only terminal ones", () => {
    let state = swapTrackerReducer(initialState, addTrackedSwap(addPayload({ swapIntentId: "a" })));
    state = swapTrackerReducer(state, addTrackedSwap(addPayload({ swapIntentId: "b" })));
    state = swapTrackerReducer(state, addTrackedSwap(addPayload({ swapIntentId: "c" })));

    state = swapTrackerReducer(
      state,
      updateSwapStatus({ swapIntentId: "a", status: "completed", now: T0 })
    );
    state = swapTrackerReducer(
      state,
      updateSwapStatus({ swapIntentId: "b", status: "failed", now: T0 })
    );
    // c stays pending

    state = swapTrackerReducer(state, clearTerminalSwaps());

    expect(Object.keys(state.swaps).sort()).toEqual(["c"]);
    expect(state.swaps["c"].status).toBe("pending");
  });
});

describe("swapTrackerSlice — pruning (TTL + terminal grace)", () => {
  it("drops completed swaps past the grace window", () => {
    const completed: TrackedSwap = {
      ...addPayload({ swapIntentId: "done" }),
      status: "completed",
      updatedAt: T0,
    };
    const state = swapTrackerReducer(
      stateWith(completed),
      pruneSwaps({ now: T0 + SWAP_TRACKER_TERMINAL_GRACE_MS + 1 })
    );
    expect(state.swaps["done"]).toBeUndefined();
  });

  it("keeps completed swaps still inside the grace window", () => {
    const completed: TrackedSwap = {
      ...addPayload({ swapIntentId: "done" }),
      status: "completed",
      updatedAt: T0,
    };
    const state = swapTrackerReducer(stateWith(completed), pruneSwaps({ now: T0 + 1000 }));
    expect(state.swaps["done"]).toBeDefined();
  });

  it("does NOT auto-prune failures — they persist until dismissed", () => {
    const failed: TrackedSwap = {
      ...addPayload({ swapIntentId: "bad" }),
      status: "failed",
      updatedAt: T0,
    };
    const state = swapTrackerReducer(
      stateWith(failed),
      pruneSwaps({ now: T0 + SWAP_TRACKER_TERMINAL_GRACE_MS * 100 })
    );
    expect(state.swaps["bad"]).toBeDefined();
  });

  it("drops any entry past the whole-slice TTL, even pending (safety net)", () => {
    const stuck: TrackedSwap = {
      ...addPayload({ swapIntentId: "old" }),
      status: "pending",
      updatedAt: T0,
    };
    const state = swapTrackerReducer(
      stateWith(stuck),
      pruneSwaps({ now: T0 + SWAP_TRACKER_TTL_MS + 1 })
    );
    expect(state.swaps["old"]).toBeUndefined();
  });
});

describe("swapTrackerSlice — survives-refresh rehydration + poll cycle", () => {
  it("rehydrated pending swaps are still pollable (re-attach polling)", () => {
    // Simulate a persisted state coming back from localStorage after a refresh.
    const rehydrated: SwapTrackerState = stateWith(
      { ...addPayload({ swapIntentId: "p1" }), status: "pending", updatedAt: T0 },
      { ...addPayload({ swapIntentId: "p2" }), status: "pending", updatedAt: T0 },
      { ...addPayload({ swapIntentId: "done" }), status: "completed", updatedAt: T0 }
    );

    expect(selectPendingIds(Object.values(rehydrated.swaps)).sort()).toEqual(["p1", "p2"]);
  });

  it("a poll response drives pending → terminal via adapter + reducer", () => {
    let state: SwapTrackerState = stateWith(
      { ...addPayload({ swapIntentId: "p1" }), status: "pending", updatedAt: T0 },
      {
        ...addPayload({ swapIntentId: "p2", kind: "cross-chain", toChainId: 137 }),
        status: "pending",
        updatedAt: T0,
      }
    );

    // Backend responds: p1 completed, p2 still reconciling (pending).
    const body = {
      statuses: [
        { swapIntentId: "p1", status: "success", externalId: "0xrealhash" },
        { swapIntentId: "p2", status: "pending" },
      ],
    };

    const updates = adaptSwapStatusResponse(body);
    for (const u of updates) {
      state = swapTrackerReducer(state, updateSwapStatus({ ...u, now: T0 + 8000 }));
    }

    expect(state.swaps["p1"].status).toBe("completed");
    expect(state.swaps["p1"].externalId).toBe("0xrealhash");
    expect(state.swaps["p2"].status).toBe("pending");
    // Only p2 remains pollable now.
    expect(selectPendingIds(Object.values(state.swaps))).toEqual(["p2"]);
  });

  it("a persisted pending entry survives a JSON serialize→restore round-trip and stays pollable", () => {
    // Exactly what redux-persist does: the slice is JSON-stringified into localStorage on write and
    // parsed back on rehydrate. A pending swap must come back byte-identical and still be pollable.
    const before: SwapTrackerState = stateWith({
      ...addPayload({ swapIntentId: "persisted", kind: "cross-chain", toChainId: 137 }),
      status: "pending",
      updatedAt: T0,
    });

    const restored: SwapTrackerState = JSON.parse(JSON.stringify(before));

    // The reducer honours restored state on the next (unrelated) action rather than resetting it.
    const next = swapTrackerReducer(restored, pruneSwaps({ now: T0 + 1000 }));
    expect(next.swaps["persisted"]).toMatchObject({ status: "pending", swapIntentId: "persisted" });
    expect(selectPendingIds(Object.values(next.swaps))).toEqual(["persisted"]);
  });
});

describe("swapTrackerSlice — clearTerminalSwaps sweeps every terminal kind", () => {
  it("drops completed/failed/expired/refunded/unknown, keeps only pending", () => {
    const state = stateWith(
      { ...addPayload({ swapIntentId: "pend" }), status: "pending", updatedAt: T0 },
      { ...addPayload({ swapIntentId: "done" }), status: "completed", updatedAt: T0 },
      { ...addPayload({ swapIntentId: "fail" }), status: "failed", updatedAt: T0 },
      { ...addPayload({ swapIntentId: "exp" }), status: "expired", updatedAt: T0 },
      { ...addPayload({ swapIntentId: "ref" }), status: "refunded", updatedAt: T0 },
      { ...addPayload({ swapIntentId: "unk" }), status: "unknown", updatedAt: T0 }
    );

    const next = swapTrackerReducer(state, clearTerminalSwaps());
    expect(Object.keys(next.swaps)).toEqual(["pend"]);
    expect(next.swaps["pend"].status).toBe("pending");
  });
});

describe("swapTrackerSlice — updateSwapStatus merge semantics", () => {
  it("keeps a previously-recorded externalId when a later update omits it", () => {
    let state = swapTrackerReducer(
      initialState,
      addTrackedSwap(addPayload({ externalId: "0xoriginal" }))
    );
    // A poll update that carries only a status must NOT wipe the on-chain reference.
    state = swapTrackerReducer(
      state,
      updateSwapStatus({ swapIntentId: "intent-1", status: "completed", now: T0 + 1 })
    );
    expect(state.swaps["intent-1"].externalId).toBe("0xoriginal");
    expect(state.swaps["intent-1"].status).toBe("completed");
  });

  it("layers in extra fields (fillTxHash / refundReason) as they arrive without clobbering others", () => {
    let state = swapTrackerReducer(
      initialState,
      addTrackedSwap(addPayload({ kind: "cross-chain", toChainId: 137 }))
    );
    state = swapTrackerReducer(
      state,
      updateSwapStatus({
        swapIntentId: "intent-1",
        status: "pending",
        now: T0 + 1,
        fillTxHash: "0xfill",
      })
    );
    state = swapTrackerReducer(
      state,
      updateSwapStatus({
        swapIntentId: "intent-1",
        status: "refunded",
        now: T0 + 2,
        refundReason: "timeout",
      })
    );
    expect(state.swaps["intent-1"]).toMatchObject({
      status: "refunded",
      fillTxHash: "0xfill",
      refundReason: "timeout",
    });
  });

  it("dismissing an untracked id is a no-op", () => {
    const state = swapTrackerReducer(initialState, dismissSwap({ swapIntentId: "ghost" }));
    expect(state).toEqual(initialState);
  });
});

describe("swapTracker persistence wiring — redux-persist-expire (24h backstop + survives-refresh)", () => {
  // Mirror redux/store.ts exactly so the test breaks if the persistence config drifts.
  // Assigned to a const first (like redux/store.ts) so the object isn't excess-property-checked
  // against ExpireReducerConfig, which doesn't type the `key` field this lib still accepts.
  const swapTrackerExpireConfig = {
    key: "swapTracker",
    expireSeconds: 86400,
    expiredState: { swaps: {} },
    autoExpire: true,
  };
  const transform = expireReducer("swapTracker", swapTrackerExpireConfig);

  const pending = (id: string): SwapTrackerState =>
    stateWith({ ...addPayload({ swapIntentId: id }), status: "pending", updatedAt: T0 });

  it("stamps __persisted_at on write and rehydrates an in-window pending swap intact", () => {
    // Outbound (persist) stamps the write time; inbound (rehydrate) restores it unchanged.
    const persisted = transform.in(pending("fresh"), "swapTracker") as SwapTrackerState & {
      __persisted_at?: number;
    };
    expect(persisted.__persisted_at).toEqual(expect.any(Number));

    const rehydrated = transform.out(persisted, "swapTracker") as SwapTrackerState;
    expect(rehydrated.swaps["fresh"]).toMatchObject({ status: "pending" });
  });

  it("resets to empty when the persisted state is older than 24h (backstop)", () => {
    const stale = { ...pending("old"), __persisted_at: Date.now() - 86_401_000 };
    const rehydrated = transform.out(stale, "swapTracker") as SwapTrackerState;
    expect(rehydrated).toEqual({ swaps: {} });
  });
});
