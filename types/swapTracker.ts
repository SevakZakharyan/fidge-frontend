/**
 * All but `unknown` come from the backend. The app sets `unknown` when a swap has been pending for
 * too long, because the backend reports ids it does not know as `pending`.
 */
export type TrackedSwapStatus =
  | "pending"
  | "completed"
  | "failed"
  | "expired"
  | "refunded"
  | "unknown";

type TrackedSwapKind = "same-chain" | "cross-chain";

export interface TrackedSwap {
  /** Issued by the backend together with the transaction to sign. */
  swapIntentId: string;
  /** Transaction hash, or order hash for a cross-chain swap. Absent for TON. */
  externalId?: string;
  kind: TrackedSwapKind;
  fromChainId: number;
  toChainId: number;
  fromSymbol: string;
  fromLogo: string;
  fromAmount: string;
  toSymbol: string;
  toLogo: string;
  toAmount: string;
  status: TrackedSwapStatus;
  submittedAt: number;
  updatedAt: number;
  /** The transaction that paid out a cross-chain swap. */
  fillTxHash?: string;
  /** The provider's own status, shown in the details. */
  orderStatus?: string;
  refundReason?: string;
}

export interface SwapTrackerState {
  swaps: Record<string, TrackedSwap>;
}
