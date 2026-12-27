import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface SwapTourState {
  /** The side the swap tour currently asks a token for. */
  requestedTokenSide: "swapFrom" | "swapTo" | null;
  isTokenPickerOpen: boolean;
}

const initialState: SwapTourState = { requestedTokenSide: null, isTokenPickerOpen: false };

/** Lets the swap tour and the token picker know about each other. */
const swapTourSlice = createSlice({
  name: "swapTour",
  initialState,
  reducers: {
    setRequestedTokenSide: (state, action: PayloadAction<SwapTourState["requestedTokenSide"]>) => {
      state.requestedTokenSide = action.payload;
    },
    setTokenPickerOpen: (state, action: PayloadAction<boolean>) => {
      state.isTokenPickerOpen = action.payload;
    },
  },
});

export const { setRequestedTokenSide, setTokenPickerOpen } = swapTourSlice.actions;
export default swapTourSlice.reducer;
