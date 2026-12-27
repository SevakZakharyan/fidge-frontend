"use client";

import { useEffect, useMemo, useRef } from "react";

import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { pruneSwaps, updateSwapStatus } from "@/redux/features/swapTrackerSlice";
import { adaptSwapStatusResponse } from "@/utils/swap-status-adapter";
import {
  SWAP_TRACKER_TERMINAL_GRACE_MS,
  SWAP_STATUS_POLL_SLOW_MS,
  chunkIds,
  nextPollDelayMs,
  oldestPendingSubmittedAt,
  selectPendingIds,
  staleUnknownIds,
} from "@/utils/swap-tracker-view";

/**
 * Polls the status of pending swaps and forgets old ones. Pending swaps are kept in the browser's
 * storage, so tracking continues after a reload.
 */
const useSwapStatusTracking = () => {
  const dispatch = useAppDispatch();
  const swaps = useAppSelector((state) => state.swapTracker.swaps);

  const swapList = useMemo(() => Object.values(swaps), [swaps]);
  const pendingIds = useMemo(() => selectPendingIds(swapList), [swapList]);
  // Polling restarts only when the set of pending swaps changes.
  const pendingKey = pendingIds.join(",");

  const pendingIdsRef = useRef<string[]>(pendingIds);
  pendingIdsRef.current = pendingIds;
  const swapListRef = useRef(swapList);
  swapListRef.current = swapList;
  const oldestPendingRef = useRef<number | null>(null);
  oldestPendingRef.current = oldestPendingSubmittedAt(swapList);

  useEffect(() => {
    dispatch(pruneSwaps({ now: Date.now() }));
  }, [dispatch, pendingKey]);

  useEffect(() => {
    if (pendingIds.length === 0) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const poll = async () => {
      const ids = pendingIdsRef.current;
      if (cancelled || ids.length === 0) return;

      const giveUpNow = Date.now();
      for (const staleId of staleUnknownIds(swapListRef.current, giveUpNow)) {
        dispatch(updateSwapStatus({ swapIntentId: staleId, status: "unknown", now: giveUpNow }));
      }

      let anyOk = false;

      try {
        const responses = await Promise.all(
          chunkIds(ids).map((chunk) =>
            fetch(
              `${process.env.NEXT_PUBLIC_API_BASE_URL}/transaction/swap-status?ids=${chunk.map(encodeURIComponent).join(",")}`
            )
          )
        );

        const now = Date.now();
        for (const response of responses) {
          if (!response.ok) continue;
          anyOk = true;
          const body = await response.json();
          for (const update of adaptSwapStatusResponse(body)) {
            dispatch(updateSwapStatus({ ...update, now }));
          }
        }
        dispatch(pruneSwaps({ now }));
      } catch (error) {
        console.error("swap-status poll failed", error);
      }

      if (cancelled) return;
      const nextDelay = anyOk
        ? nextPollDelayMs(oldestPendingRef.current, Date.now())
        : SWAP_STATUS_POLL_SLOW_MS;
      timer = setTimeout(poll, nextDelay);
    };

    void poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [pendingKey, pendingIds.length, dispatch]);

  // Removes a completed swap in time even when nothing is left to poll.
  useEffect(() => {
    const completed = swapList.filter((s) => s.status === "completed");
    if (completed.length === 0) return;

    const now = Date.now();
    const soonestDue = Math.min(
      ...completed.map((s) => s.updatedAt + SWAP_TRACKER_TERMINAL_GRACE_MS)
    );
    const delay = Math.max(0, soonestDue - now) + 50;
    const timer = setTimeout(() => dispatch(pruneSwaps({ now: Date.now() })), delay);

    return () => clearTimeout(timer);
  }, [swapList, dispatch]);
};

export default useSwapStatusTracking;
