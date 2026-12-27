import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export const initialState = {
  autoMaxSlippage: true,
  maxSlippage: "0.5",
  transactionDeadline: "20",
  crossChainReceiverAddress: "",
  nativeUnsupportedRoute: null,
} as {
  autoMaxSlippage: boolean;
  maxSlippage: string;
  transactionDeadline: string;
  crossChainReceiverAddress: string;
  /** The route, as `from:to` chain ids, on which the backend cannot sell the native token. */
  nativeUnsupportedRoute: string | null;
};

const tradeSwapSettingsSlice = createSlice({
  name: "tradeSwapSettings",
  initialState: initialState,
  reducers: {
    setAutoMaxSlippage: (state, action: PayloadAction<boolean>) => {
      state["autoMaxSlippage"] = action.payload;
    },
    setMaxSlippage: (state, action: PayloadAction<string>) => {
      state["maxSlippage"] = action.payload;
    },
    setTransactionDeadline: (state, action: PayloadAction<string>) => {
      state["transactionDeadline"] = action.payload;
    },
    setCrossChainReceiverAddress: (state, action: PayloadAction<string>) => {
      state.crossChainReceiverAddress = action.payload;
    },
    setNativeUnsupportedRoute: (state, action: PayloadAction<string | null>) => {
      state.nativeUnsupportedRoute = action.payload;
    },
  },
});

export const {
  setMaxSlippage,
  setAutoMaxSlippage,
  setTransactionDeadline,
  setCrossChainReceiverAddress,
  setNativeUnsupportedRoute,
} = tradeSwapSettingsSlice.actions;
export default tradeSwapSettingsSlice.reducer;
