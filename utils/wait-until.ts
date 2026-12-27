import { sleep } from "@/utils/sleep";

/** Checks a condition until it holds. Resolves to `false` when the time runs out first. */
export const waitUntil = async (
  isDone: () => boolean | undefined,
  timeoutMs = 4000,
  intervalMs = 120
): Promise<boolean> => {
  const deadline = Date.now() + timeoutMs;

  while (!isDone()) {
    if (Date.now() >= deadline) return false;
    await sleep(intervalMs);
  }

  return true;
};
