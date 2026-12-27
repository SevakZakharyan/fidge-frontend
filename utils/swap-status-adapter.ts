import type { TrackedSwapStatus } from "@/types/swapTracker";

interface SwapStatusUpdate {
  swapIntentId: string;
  status: TrackedSwapStatus;
  externalId?: string;
  fillTxHash?: string;
  orderStatus?: string;
  refundReason?: string;
}

const KNOWN_STATUSES: readonly TrackedSwapStatus[] = [
  "pending",
  "completed",
  "failed",
  "expired",
  "refunded",
];

/**
 * Maps a provider status to ours. An unknown one stays `pending`, so a swap is never reported as
 * finished by mistake.
 */
export const normalizeSwapStatus = (raw: unknown): TrackedSwapStatus => {
  if (typeof raw !== "string") return "pending";
  const value = raw.trim().toLowerCase();

  if (value === "success" || value === "filled" || value === "executed" || value === "settled") {
    return "completed";
  }
  if (value === "cancelled" || value === "canceled") return "failed";
  if (value === "refund" || value === "refunded") return "refunded";

  return (KNOWN_STATUSES as readonly string[]).includes(value)
    ? (value as TrackedSwapStatus)
    : "pending";
};

const asString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

/**
 * Reads the swap-status response. Malformed entries are skipped, so a bad answer cannot break the
 * tracker.
 */
export const adaptSwapStatusResponse = (body: unknown): SwapStatusUpdate[] => {
  const list = Array.isArray(body)
    ? body
    : body && typeof body === "object" && Array.isArray((body as Record<string, unknown>).statuses)
      ? ((body as Record<string, unknown>).statuses as unknown[])
      : [];

  const updates: SwapStatusUpdate[] = [];

  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as Record<string, unknown>;
    const swapIntentId = asString(entry.swapIntentId);
    if (!swapIntentId) continue;

    updates.push({
      swapIntentId,
      status: normalizeSwapStatus(entry.status),
      externalId: asString(entry.externalId),
      fillTxHash: asString(entry.fillTxHash),
      orderStatus: asString(entry.orderStatus),
      refundReason: asString(entry.refundReason),
    });
  }

  return updates;
};
