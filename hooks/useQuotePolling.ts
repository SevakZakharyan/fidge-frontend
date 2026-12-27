import { useEffect, useRef } from "react";

export const QUOTE_MAX_CONSECUTIVE_FAILURES = 4;

interface UseQuotePollingProps {
  /** Return `true` when a quote was applied successfully; `false` on API/network/handled errors. */
  makeQuote: () => Promise<boolean | void>;
  retries: number;
  intervalMS: number;
  shouldPoll: boolean;
  onPollingDone?: () => void;
  restartToken?: number;
  /** Defaults to {@link QUOTE_MAX_CONSECUTIVE_FAILURES}. Pass `0` to disable. */
  maxConsecutiveFailures?: number;
  onConsecutiveFailuresLimit?: () => void;
}

export const useQuotePolling = ({
  makeQuote,
  retries,
  intervalMS,
  shouldPoll,
  onPollingDone,
  restartToken = 0,
  maxConsecutiveFailures = QUOTE_MAX_CONSECUTIVE_FAILURES,
  onConsecutiveFailuresLimit,
}: UseQuotePollingProps) => {
  const makeQuoteRef = useRef(makeQuote);
  const onPollingDoneRef = useRef(onPollingDone);
  const onConsecutiveFailuresLimitRef = useRef(onConsecutiveFailuresLimit);

  makeQuoteRef.current = makeQuote;
  onPollingDoneRef.current = onPollingDone;
  onConsecutiveFailuresLimitRef.current = onConsecutiveFailuresLimit;

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let retryAttempts = retries;
    let consecutiveFailures = 0;
    let cancelled = false;

    const limit = maxConsecutiveFailures > 0 ? maxConsecutiveFailures : Number.POSITIVE_INFINITY;

    /** Resolves to `false` once too many attempts in a row have failed. */
    const recordAttempt = async (): Promise<boolean> => {
      const hasFailed = await makeQuoteRef.current().then(
        (result) => result === false,
        (error: unknown) => {
          console.error("Quote polling failed:", error);

          return true;
        }
      );

      consecutiveFailures = hasFailed ? consecutiveFailures + 1 : 0;

      if (consecutiveFailures < limit) return true;

      onConsecutiveFailuresLimitRef.current?.();

      return false;
    };

    const clearTimer = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    if (!shouldPoll || retries <= 0) {
      return clearTimer;
    }

    void (async () => {
      const keepGoing = await recordAttempt();
      if (cancelled || !keepGoing) {
        return;
      }

      intervalId = setInterval(async () => {
        if (cancelled) {
          clearTimer();

          return;
        }

        if (retryAttempts <= 0) {
          clearTimer();
          onPollingDoneRef.current?.();

          return;
        }

        retryAttempts -= 1;

        const continuePolling = await recordAttempt();
        if (!continuePolling) {
          clearTimer();
        }
      }, intervalMS);
    })();

    return () => {
      cancelled = true;
      clearTimer();
    };
  }, [retries, intervalMS, shouldPoll, restartToken, maxConsecutiveFailures]);
};
