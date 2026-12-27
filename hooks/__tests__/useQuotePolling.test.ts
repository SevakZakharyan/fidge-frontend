// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";

import { useQuotePolling, QUOTE_MAX_CONSECUTIVE_FAILURES } from "@/hooks/useQuotePolling";

/**
 * Quote polling drives the whole quote UX (swap page + landing widget). These lock in the loop
 * shape: an immediate first attempt, one attempt per interval tick until `retries` is exhausted,
 * a consecutive-failure circuit breaker, and clean teardown.
 */
describe("useQuotePolling", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  const flush = () => vi.advanceTimersByTimeAsync(0);

  it("does nothing when shouldPoll is false", async () => {
    const makeQuote = vi.fn().mockResolvedValue(true);
    renderHook(() =>
      useQuotePolling({ makeQuote, retries: 5, intervalMS: 1000, shouldPoll: false })
    );
    await flush();
    expect(makeQuote).not.toHaveBeenCalled();
  });

  it("does nothing when retries <= 0", async () => {
    const makeQuote = vi.fn().mockResolvedValue(true);
    renderHook(() =>
      useQuotePolling({ makeQuote, retries: 0, intervalMS: 1000, shouldPoll: true })
    );
    await flush();
    expect(makeQuote).not.toHaveBeenCalled();
  });

  it("fires an immediate first attempt without waiting for the interval", async () => {
    const makeQuote = vi.fn().mockResolvedValue(true);
    renderHook(() =>
      useQuotePolling({ makeQuote, retries: 3, intervalMS: 1000, shouldPoll: true })
    );
    await flush();
    expect(makeQuote).toHaveBeenCalledTimes(1);
  });

  it("polls one attempt per interval tick, then calls onPollingDone when retries run out", async () => {
    const makeQuote = vi.fn().mockResolvedValue(true);
    const onPollingDone = vi.fn();
    renderHook(() =>
      useQuotePolling({ makeQuote, retries: 3, intervalMS: 1000, shouldPoll: true, onPollingDone })
    );
    await flush(); // immediate attempt #1

    await vi.advanceTimersByTimeAsync(1000); // #2
    await vi.advanceTimersByTimeAsync(1000); // #3
    await vi.advanceTimersByTimeAsync(1000); // #4 (retryAttempts hits 0)
    expect(makeQuote).toHaveBeenCalledTimes(4);
    expect(onPollingDone).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1000); // next tick: retries exhausted -> stop
    expect(onPollingDone).toHaveBeenCalledTimes(1);
    // No further attempts after done.
    await vi.advanceTimersByTimeAsync(3000);
    expect(makeQuote).toHaveBeenCalledTimes(4);
  });

  it("stops via the consecutive-failure circuit breaker after N false results", async () => {
    const makeQuote = vi.fn().mockResolvedValue(false); // every attempt "fails"
    const onLimit = vi.fn();
    const onPollingDone = vi.fn();
    renderHook(() =>
      useQuotePolling({
        makeQuote,
        retries: 20,
        intervalMS: 1000,
        shouldPoll: true,
        onConsecutiveFailuresLimit: onLimit,
        onPollingDone,
      })
    );
    await flush(); // attempt #1 (fail 1)
    // default limit is 4 -> attempts 2,3,4 push it over.
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(1000);

    expect(makeQuote).toHaveBeenCalledTimes(QUOTE_MAX_CONSECUTIVE_FAILURES);
    expect(onLimit).toHaveBeenCalledTimes(1);
    expect(onPollingDone).not.toHaveBeenCalled();

    // Breaker stopped the loop — no more attempts.
    await vi.advanceTimersByTimeAsync(5000);
    expect(makeQuote).toHaveBeenCalledTimes(QUOTE_MAX_CONSECUTIVE_FAILURES);
  });

  it("a success resets the consecutive-failure counter (no premature stop)", async () => {
    // fail, fail, fail, SUCCESS, fail, fail, fail — never 4 in a row, so the breaker never trips.
    const makeQuote = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
      .mockResolvedValue(false);
    const onLimit = vi.fn();
    renderHook(() =>
      useQuotePolling({
        makeQuote,
        retries: 10,
        intervalMS: 1000,
        shouldPoll: true,
        onConsecutiveFailuresLimit: onLimit,
      })
    );
    await flush();
    for (let i = 0; i < 6; i++) await vi.advanceTimersByTimeAsync(1000);
    expect(onLimit).not.toHaveBeenCalled();
  });

  it("treats a thrown error as a failure but keeps polling (until the breaker)", async () => {
    const makeQuote = vi.fn().mockRejectedValue(new Error("network"));
    const onLimit = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderHook(() =>
      useQuotePolling({
        makeQuote,
        retries: 20,
        intervalMS: 1000,
        shouldPoll: true,
        onConsecutiveFailuresLimit: onLimit,
      })
    );
    await flush();
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(1000);
    expect(onLimit).toHaveBeenCalledTimes(1);
  });

  it("maxConsecutiveFailures=0 disables the breaker (polls until retries run out)", async () => {
    const makeQuote = vi.fn().mockResolvedValue(false);
    const onLimit = vi.fn();
    const onPollingDone = vi.fn();
    renderHook(() =>
      useQuotePolling({
        makeQuote,
        retries: 3,
        intervalMS: 1000,
        shouldPoll: true,
        maxConsecutiveFailures: 0,
        onConsecutiveFailuresLimit: onLimit,
        onPollingDone,
      })
    );
    await flush();
    for (let i = 0; i < 4; i++) await vi.advanceTimersByTimeAsync(1000);
    expect(onLimit).not.toHaveBeenCalled();
    expect(onPollingDone).toHaveBeenCalledTimes(1); // exhausted retries instead
  });

  it("stops polling after unmount (no attempts fire post-teardown)", async () => {
    const makeQuote = vi.fn().mockResolvedValue(true);
    const { unmount } = renderHook(() =>
      useQuotePolling({ makeQuote, retries: 5, intervalMS: 1000, shouldPoll: true })
    );
    await flush();
    expect(makeQuote).toHaveBeenCalledTimes(1);
    unmount();
    await vi.advanceTimersByTimeAsync(5000);
    expect(makeQuote).toHaveBeenCalledTimes(1);
  });

  it("restarts a fresh polling session when restartToken changes", async () => {
    const makeQuote = vi.fn().mockResolvedValue(true);
    const { rerender } = renderHook(
      ({ token }) =>
        useQuotePolling({
          makeQuote,
          retries: 2,
          intervalMS: 1000,
          shouldPoll: true,
          restartToken: token,
        }),
      { initialProps: { token: 0 } }
    );
    await flush();
    expect(makeQuote).toHaveBeenCalledTimes(1);

    rerender({ token: 1 }); // new session -> immediate attempt again
    await flush();
    expect(makeQuote).toHaveBeenCalledTimes(2);
  });
});
