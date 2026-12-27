import type { TrackedSwap, TrackedSwapStatus } from "@/types/swapTracker";

const TERMINAL_STATUSES: readonly TrackedSwapStatus[] = [
  "completed",
  "failed",
  "expired",
  "refunded",
  "unknown",
];

export const isTerminalStatus = (status: TrackedSwapStatus): boolean =>
  TERMINAL_STATUSES.includes(status);

export const isFailureStatus = (status: TrackedSwapStatus): boolean =>
  status === "failed" || status === "expired" || status === "refunded" || status === "unknown";

export type SwapVisual = "pending" | "success" | "error";

export const swapStatusVisual = (status: TrackedSwapStatus): SwapVisual => {
  if (status === "pending") return "pending";
  if (status === "completed") return "success";

  return "error";
};

interface IndicatorState {
  visible: boolean;
  /** A pending swap wins over a failed one, and a failed one over a completed one. */
  visual: SwapVisual;
  total: number;
  pendingCount: number;
  issueCount: number;
  /** How many swaps are in the state that `visual` shows. */
  count: number;
}

/** Sums up all tracked swaps for the status pill. */
export const deriveIndicatorState = (swaps: TrackedSwap[]): IndicatorState => {
  const pendingCount = swaps.filter((s) => s.status === "pending").length;
  const issueCount = swaps.filter((s) => isFailureStatus(s.status)).length;
  const successCount = swaps.filter((s) => s.status === "completed").length;

  let visual: SwapVisual = "success";
  if (pendingCount > 0) {
    visual = "pending";
  } else if (issueCount > 0) {
    visual = "error";
  }

  const count =
    visual === "pending" ? pendingCount : visual === "error" ? issueCount : successCount;

  return {
    visible: swaps.length > 0,
    visual,
    total: swaps.length,
    pendingCount,
    issueCount,
    count,
  };
};

export const sortBySubmittedDesc = (swaps: TrackedSwap[]): TrackedSwap[] =>
  [...swaps].sort((a, b) => b.submittedAt - a.submittedAt);

export const selectPendingIds = (swaps: TrackedSwap[]): string[] =>
  swaps.filter((s) => s.status === "pending").map((s) => s.swapIntentId);

/** The backend rejects requests with more ids than this. */
export const MAX_IDS_PER_POLL = 25;

export const chunkIds = (ids: string[], size: number = MAX_IDS_PER_POLL): string[][] => {
  if (size <= 0) return ids.length ? [ids] : [];
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += size) {
    chunks.push(ids.slice(i, i + size));
  }

  return chunks;
};

/** The backend reports an id it does not know as `pending`, so tracking stops after this long. */
export const SWAP_STATUS_MAX_TRACK_MS = 18 * 60_000;

/** Ids of swaps that have been pending for too long to keep tracking. */
export const staleUnknownIds = (
  swaps: TrackedSwap[],
  now: number,
  maxTrackMs: number = SWAP_STATUS_MAX_TRACK_MS
): string[] =>
  swaps
    .filter((s) => s.status === "pending" && now - s.submittedAt >= maxTrackMs)
    .map((s) => s.swapIntentId);

export const SWAP_STATUS_POLL_BASE_MS = 7_000;
/** Cross-chain swaps can take long, so polling slows down after this time. */
export const SWAP_STATUS_BACKOFF_AFTER_MS = 3 * 60_000;
export const SWAP_STATUS_POLL_SLOW_MS = 20_000;

/** The oldest pending swap sets the pace, so a new one does not speed up polling for the others. */
export const nextPollDelayMs = (
  oldestPendingSubmittedAt: number | null,
  now: number,
  baseMs: number = SWAP_STATUS_POLL_BASE_MS,
  slowMs: number = SWAP_STATUS_POLL_SLOW_MS,
  backoffAfterMs: number = SWAP_STATUS_BACKOFF_AFTER_MS
): number => {
  if (oldestPendingSubmittedAt == null) return baseMs;

  return now - oldestPendingSubmittedAt >= backoffAfterMs ? slowMs : baseMs;
};

export const oldestPendingSubmittedAt = (swaps: TrackedSwap[]): number | null => {
  const pending = swaps.filter((s) => s.status === "pending");
  if (pending.length === 0) return null;

  return pending.reduce((min, s) => Math.min(min, s.submittedAt), Number.POSITIVE_INFINITY);
};

/** Every swap is dropped after this long, whatever its status. */
export const SWAP_TRACKER_TTL_MS = 24 * 60 * 60_000;
/** A completed swap leaves the pill this long after it finished. */
export const SWAP_TRACKER_TERMINAL_GRACE_MS = 30_000;

/** Ids of swaps to forget. Failed swaps stay until the user dismisses them. */
export const swapsToPrune = (
  swaps: TrackedSwap[],
  now: number,
  ttlMs: number = SWAP_TRACKER_TTL_MS,
  terminalGraceMs: number = SWAP_TRACKER_TERMINAL_GRACE_MS
): string[] =>
  swaps
    .filter(
      (s) =>
        now - s.submittedAt >= ttlMs ||
        (s.status === "completed" && now - s.updatedAt >= terminalGraceMs)
    )
    .map((s) => s.swapIntentId);

export const formatElapsed = (fromMs: number, now: number): string => {
  const seconds = Math.max(0, Math.floor((now - fromMs) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);

  return `${hours}h ago`;
};
