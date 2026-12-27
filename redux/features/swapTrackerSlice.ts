import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import type { SwapTrackerState, TrackedSwap } from "@/types/swapTracker";
import { swapsToPrune } from "@/utils/swap-tracker-view";

/**
 * Submitted swaps by `swapIntentId`. They are kept in the browser's storage, so tracking continues
 * after a reload. Reducers get the current time from their action, which keeps them pure.
 */
export const initialState: SwapTrackerState = {
  swaps: {},
};

export type AddTrackedSwapPayload = Omit<TrackedSwap, "status" | "updatedAt"> & {
  updatedAt?: number;
};

interface UpdateSwapStatusPayload {
  swapIntentId: string;
  status: TrackedSwap["status"];
  now: number;
  externalId?: string;
  fillTxHash?: string;
  orderStatus?: string;
  refundReason?: string;
}

const swapTrackerSlice = createSlice({
  name: "swapTracker",
  initialState,
  reducers: {
    addTrackedSwap: (state, action: PayloadAction<AddTrackedSwapPayload>) => {
      const { updatedAt, ...rest } = action.payload;
      state.swaps[rest.swapIntentId] = {
        ...rest,
        status: "pending",
        updatedAt: updatedAt ?? rest.submittedAt,
      };
    },

    /** Merge a status update from the backend. No-op for an id we no longer track. */
    updateSwapStatus: (state, action: PayloadAction<UpdateSwapStatusPayload>) => {
      const existing = state.swaps[action.payload.swapIntentId];
      if (!existing) return;

      existing.status = action.payload.status;
      existing.updatedAt = action.payload.now;
      if (action.payload.externalId) existing.externalId = action.payload.externalId;
      if (action.payload.fillTxHash) existing.fillTxHash = action.payload.fillTxHash;
      if (action.payload.orderStatus) existing.orderStatus = action.payload.orderStatus;
      if (action.payload.refundReason) existing.refundReason = action.payload.refundReason;
    },

    /** User cleared a single (usually terminal) entry from the pill. */
    dismissSwap: (state, action: PayloadAction<{ swapIntentId: string }>) => {
      delete state.swaps[action.payload.swapIntentId];
    },

    /** "Clear all" — drop every terminal entry, leave pending ones polling. */
    clearTerminalSwaps: (state) => {
      for (const [id, swap] of Object.entries(state.swaps)) {
        if (swap.status !== "pending") {
          delete state.swaps[id];
        }
      }
    },

    /** Enforce the whole-entry TTL + terminal grace window. Driven by the poll hook tick. */
    pruneSwaps: (state, action: PayloadAction<{ now: number }>) => {
      const stale = swapsToPrune(Object.values(state.swaps), action.payload.now);
      for (const id of stale) {
        delete state.swaps[id];
      }
    },
  },
});

export const { addTrackedSwap, updateSwapStatus, dismissSwap, clearTerminalSwaps, pruneSwaps } =
  swapTrackerSlice.actions;

export default swapTrackerSlice.reducer;
