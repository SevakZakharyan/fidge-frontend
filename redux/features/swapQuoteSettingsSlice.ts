import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const initialState = {
  retries: 30,
  intervalMS: 3000,
} as { retries: number; intervalMS: number };

const swapQuoteSettingsSlice = createSlice({
  name: "swapQuoteSettings",
  initialState: initialState,
  reducers: {
    stopQuoting: (state) => {
      state.retries = 0;
    },
    setRetries: (state, action: PayloadAction<{ retries: number }>) => {
      state.retries = action.payload.retries;
    },
    resetRetriesCount: (state) => {
      state.retries = 30;
    },
  },
});

export const { setRetries, resetRetriesCount, stopQuoting } = swapQuoteSettingsSlice.actions;
export default swapQuoteSettingsSlice.reducer;
