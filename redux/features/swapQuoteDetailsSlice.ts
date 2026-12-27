import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type SwapQuoteDetails = {
  feePercent: number;
  maxSlippagePercent: number;
  autoMaxSlippage: boolean;
  feeAmount: string | null;
  receivingAtLeast: string;
  networkCost: string;
  gasCostInNativeToken: string;
  /** Solana only: the part of the network cost that comes back, in SOL. Set when SOL is bought. */
  refundableNetworkCostInNativeToken?: string;
  maxImpactReached?: boolean;
};

const initialState: SwapQuoteDetails = {
  feePercent: 0.25,
  feeAmount: "",
  receivingAtLeast: "",
  autoMaxSlippage: true,
  maxSlippagePercent: 0.5,
  networkCost: "",
  gasCostInNativeToken: "0",
  refundableNetworkCostInNativeToken: undefined,
  maxImpactReached: false,
};

const swapQuoteDetailsSlice = createSlice({
  name: "swapQuoteDetailsSlice",
  initialState,
  reducers: {
    setMaxImpactReached: (state, action: PayloadAction<{ maxImpactReached: boolean }>) => {
      const { maxImpactReached } = action.payload;
      state.maxImpactReached = maxImpactReached;
      state.receivingAtLeast = "";
      state.networkCost = "";
      state.refundableNetworkCostInNativeToken = undefined;
    },
    setTradeDetails: (state, action: PayloadAction<SwapQuoteDetails>) => {
      Object.assign(state, action.payload);
    },
    resetSwapQuoteDetails: () => initialState,
  },
});

export const { setTradeDetails, setMaxImpactReached, resetSwapQuoteDetails } =
  swapQuoteDetailsSlice.actions;
export default swapQuoteDetailsSlice.reducer;
