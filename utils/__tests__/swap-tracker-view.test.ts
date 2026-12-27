import { describe, it, expect } from "vitest";

import type { TrackedSwap } from "@/types/swapTracker";
import {
  deriveIndicatorState,
  swapStatusVisual,
  isTerminalStatus,
  isFailureStatus,
  selectPendingIds,
  sortBySubmittedDesc,
  oldestPendingSubmittedAt,
  nextPollDelayMs,
  formatElapsed,
  chunkIds,
  staleUnknownIds,
  swapsToPrune,
  MAX_IDS_PER_POLL,
  SWAP_STATUS_MAX_TRACK_MS,
  SWAP_STATUS_POLL_BASE_MS,
  SWAP_STATUS_POLL_SLOW_MS,
  SWAP_STATUS_BACKOFF_AFTER_MS,
  SWAP_TRACKER_TTL_MS,
  SWAP_TRACKER_TERMINAL_GRACE_MS,
} from "../swap-tracker-view";

const T0 = 1_700_000_000_000;

const swap = (overrides: Partial<TrackedSwap> = {}): TrackedSwap => ({
  swapIntentId: "i",
  kind: "same-chain",
  fromChainId: 1,
  toChainId: 1,
  fromSymbol: "USDC",
  fromLogo: "",
  fromAmount: "1",
  toSymbol: "ETH",
  toLogo: "",
  toAmount: "1",
  status: "pending",
  submittedAt: T0,
  updatedAt: T0,
  ...overrides,
});

describe("status classification", () => {
  it("marks the four terminal statuses terminal, pending not", () => {
    expect(isTerminalStatus("pending")).toBe(false);
    expect(["completed", "failed", "expired", "refunded"].every(isTerminalStatus as never)).toBe(
      true
    );
  });

  it("failure = anything terminal except completed", () => {
    expect(isFailureStatus("completed")).toBe(false);
    expect(isFailureStatus("failed")).toBe(true);
    expect(isFailureStatus("expired")).toBe(true);
    expect(isFailureStatus("refunded")).toBe(true);
  });

  it("maps each status to its visual bucket", () => {
    expect(swapStatusVisual("pending")).toBe("pending");
    expect(swapStatusVisual("completed")).toBe("success");
    expect(swapStatusVisual("failed")).toBe("error");
    expect(swapStatusVisual("expired")).toBe("error");
    expect(swapStatusVisual("refunded")).toBe("error");
  });

  it("treats the client-only `unknown` as a terminal failure with error styling", () => {
    expect(isTerminalStatus("unknown")).toBe(true);
    expect(isFailureStatus("unknown")).toBe(true);
    expect(swapStatusVisual("unknown")).toBe("error");
    expect(deriveIndicatorState([swap({ status: "unknown" })]).visual).toBe("error");
  });
});

describe("deriveIndicatorState — chip visual per status", () => {
  it("hidden when empty", () => {
    expect(deriveIndicatorState([])).toMatchObject({ visible: false, total: 0, pendingCount: 0 });
  });

  it("single pending → pending visual", () => {
    expect(deriveIndicatorState([swap()])).toMatchObject({
      visible: true,
      visual: "pending",
      pendingCount: 1,
    });
  });

  it("single completed → success visual", () => {
    expect(deriveIndicatorState([swap({ status: "completed" })])).toMatchObject({
      visual: "success",
    });
  });

  it.each(["failed", "expired", "refunded"] as const)("single %s → error visual", (status) => {
    expect(deriveIndicatorState([swap({ status })]).visual).toBe("error");
  });

  it("pending dominates over terminal outcomes (multiple concurrent)", () => {
    const state = deriveIndicatorState([
      swap({ swapIntentId: "a", status: "pending" }),
      swap({ swapIntentId: "b", status: "failed" }),
      swap({ swapIntentId: "c", status: "completed" }),
    ]);
    expect(state).toMatchObject({ visual: "pending", total: 3, pendingCount: 1 });
  });

  it("failure outranks success when nothing pending", () => {
    const state = deriveIndicatorState([
      swap({ swapIntentId: "a", status: "completed" }),
      swap({ swapIntentId: "b", status: "failed" }),
    ]);
    expect(state.visual).toBe("error");
  });
});

describe("selectors + ordering", () => {
  it("selectPendingIds returns only pending ids", () => {
    const ids = selectPendingIds([
      swap({ swapIntentId: "a", status: "pending" }),
      swap({ swapIntentId: "b", status: "completed" }),
      swap({ swapIntentId: "c", status: "pending" }),
    ]);
    expect(ids.sort()).toEqual(["a", "c"]);
  });

  it("sortBySubmittedDesc puts newest first without mutating input", () => {
    const input = [
      swap({ swapIntentId: "old", submittedAt: T0 }),
      swap({ swapIntentId: "new", submittedAt: T0 + 100 }),
    ];
    const sorted = sortBySubmittedDesc(input);
    expect(sorted.map((s) => s.swapIntentId)).toEqual(["new", "old"]);
    expect(input[0].swapIntentId).toBe("old");
  });

  it("oldestPendingSubmittedAt ignores terminal swaps", () => {
    expect(
      oldestPendingSubmittedAt([
        swap({ swapIntentId: "a", status: "completed", submittedAt: T0 - 5000 }),
        swap({ swapIntentId: "b", status: "pending", submittedAt: T0 }),
      ])
    ).toBe(T0);
    expect(oldestPendingSubmittedAt([swap({ status: "completed" })])).toBeNull();
  });
});

describe("poll cadence backoff", () => {
  it("uses the base interval while fresh", () => {
    expect(nextPollDelayMs(T0, T0 + 1000)).toBe(SWAP_STATUS_POLL_BASE_MS);
  });

  it("backs off to the slow interval after the threshold", () => {
    expect(nextPollDelayMs(T0, T0 + SWAP_STATUS_BACKOFF_AFTER_MS + 1)).toBe(
      SWAP_STATUS_POLL_SLOW_MS
    );
  });

  it("defaults to base when nothing pending", () => {
    expect(nextPollDelayMs(null, T0)).toBe(SWAP_STATUS_POLL_BASE_MS);
  });
});

describe("chunkIds — batch under the 25-id cap", () => {
  it("returns [] for no ids (never poll an empty list)", () => {
    expect(chunkIds([])).toEqual([]);
  });

  it("keeps a single chunk at or below the cap", () => {
    const ids = Array.from({ length: MAX_IDS_PER_POLL }, (_, i) => `id-${i}`);
    expect(chunkIds(ids)).toHaveLength(1);
  });

  it("splits into batches no larger than the cap", () => {
    const ids = Array.from({ length: MAX_IDS_PER_POLL * 2 + 3 }, (_, i) => `id-${i}`);
    const chunks = chunkIds(ids);
    expect(chunks).toHaveLength(3);
    expect(chunks[0]).toHaveLength(MAX_IDS_PER_POLL);
    expect(chunks[2]).toHaveLength(3);
    expect(chunks.flat()).toEqual(ids);
  });
});

describe("staleUnknownIds — give-up guard (bogus id reads pending forever)", () => {
  it("flags pending swaps past the max tracking duration", () => {
    const ids = staleUnknownIds(
      [
        swap({
          swapIntentId: "old",
          status: "pending",
          submittedAt: T0 - SWAP_STATUS_MAX_TRACK_MS - 1,
        }),
        swap({ swapIntentId: "fresh", status: "pending", submittedAt: T0 }),
      ],
      T0
    );
    expect(ids).toEqual(["old"]);
  });

  it("never flags already-terminal swaps", () => {
    const ids = staleUnknownIds(
      [
        swap({
          swapIntentId: "done",
          status: "completed",
          submittedAt: T0 - SWAP_STATUS_MAX_TRACK_MS * 2,
        }),
      ],
      T0
    );
    expect(ids).toEqual([]);
  });
});

describe("formatElapsed", () => {
  it("renders human buckets", () => {
    expect(formatElapsed(T0, T0 + 2000)).toBe("just now");
    expect(formatElapsed(T0, T0 + 30_000)).toBe("30s ago");
    expect(formatElapsed(T0, T0 + 5 * 60_000)).toBe("5m ago");
    expect(formatElapsed(T0, T0 + 2 * 3_600_000)).toBe("2h ago");
  });

  it('clamps a future/clock-skewed timestamp to "just now" instead of a negative label', () => {
    expect(formatElapsed(T0 + 10_000, T0)).toBe("just now");
  });

  it("crosses the 60s and 60m boundaries cleanly", () => {
    expect(formatElapsed(T0, T0 + 59_000)).toBe("59s ago");
    expect(formatElapsed(T0, T0 + 60_000)).toBe("1m ago");
    expect(formatElapsed(T0, T0 + 59 * 60_000)).toBe("59m ago");
    expect(formatElapsed(T0, T0 + 60 * 60_000)).toBe("1h ago");
  });
});

// ── Gap-fill: exact boundaries the task calls out (chunk at 25/26, backoff threshold, give-up guard) ──
describe("chunkIds — 25 ok / 26 → 2 chunks boundary (backend 400s above 25)", () => {
  it("keeps exactly 25 ids in a single chunk", () => {
    const ids = Array.from({ length: 25 }, (_, i) => `id-${i}`);
    const chunks = chunkIds(ids);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toHaveLength(25);
  });

  it("splits 26 ids into 2 chunks of 25 + 1", () => {
    const ids = Array.from({ length: 26 }, (_, i) => `id-${i}`);
    const chunks = chunkIds(ids);
    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toHaveLength(25);
    expect(chunks[1]).toHaveLength(1);
    expect(chunks.flat()).toEqual(ids);
  });

  it("never yields an empty chunk (an empty ids list produces zero requests)", () => {
    expect(chunkIds([])).toEqual([]);
    expect(chunkIds(["a", "b"])).toEqual([["a", "b"]]);
  });
});

describe("nextPollDelayMs — exact backoff threshold", () => {
  it("is still base ONE ms before the threshold, slow exactly AT it", () => {
    expect(nextPollDelayMs(T0, T0 + SWAP_STATUS_BACKOFF_AFTER_MS - 1)).toBe(
      SWAP_STATUS_POLL_BASE_MS
    );
    expect(nextPollDelayMs(T0, T0 + SWAP_STATUS_BACKOFF_AFTER_MS)).toBe(SWAP_STATUS_POLL_SLOW_MS);
  });

  it("honours custom base/slow/threshold overrides", () => {
    expect(nextPollDelayMs(T0, T0 + 100, 1000, 9000, 500)).toBe(1000);
    expect(nextPollDelayMs(T0, T0 + 600, 1000, 9000, 500)).toBe(9000);
  });
});

describe("staleUnknownIds — exact max-track boundary (~18 min)", () => {
  it("flags a pending swap AT/just past the max, leaves a fresh one alone", () => {
    const ids = staleUnknownIds(
      [
        swap({ swapIntentId: "at", status: "pending", submittedAt: T0 - SWAP_STATUS_MAX_TRACK_MS }),
        swap({
          swapIntentId: "just-under",
          status: "pending",
          submittedAt: T0 - SWAP_STATUS_MAX_TRACK_MS + 1,
        }),
      ],
      T0
    );
    expect(ids).toEqual(["at"]);
  });

  it("the max-track window is the documented ~18 minutes", () => {
    expect(SWAP_STATUS_MAX_TRACK_MS).toBe(18 * 60_000);
  });
});

describe("swapsToPrune — TTL vs terminal-grace policy per status", () => {
  it("prunes a completed swap only after the grace window, never before", () => {
    const done = swap({
      swapIntentId: "done",
      status: "completed",
      submittedAt: T0,
      updatedAt: T0,
    });
    expect(swapsToPrune([done], T0 + SWAP_TRACKER_TERMINAL_GRACE_MS - 1)).toEqual([]);
    expect(swapsToPrune([done], T0 + SWAP_TRACKER_TERMINAL_GRACE_MS)).toEqual(["done"]);
  });

  it.each(["failed", "expired", "refunded", "unknown"] as const)(
    "never grace-prunes a %s swap (failures persist until dismissed)",
    (status) => {
      const bad = swap({ swapIntentId: "x", status, submittedAt: T0, updatedAt: T0 });
      expect(swapsToPrune([bad], T0 + SWAP_TRACKER_TERMINAL_GRACE_MS * 1000)).toEqual([]);
    }
  );

  it("prunes ANY status past the whole-entry TTL (safety net vs unbounded growth)", () => {
    const stuck = swap({
      swapIntentId: "stuck",
      status: "pending",
      submittedAt: T0,
      updatedAt: T0,
    });
    const oldFail = swap({
      swapIntentId: "oldfail",
      status: "failed",
      submittedAt: T0,
      updatedAt: T0,
    });
    const ids = swapsToPrune([stuck, oldFail], T0 + SWAP_TRACKER_TTL_MS);
    expect(ids.sort()).toEqual(["oldfail", "stuck"]);
  });
});
