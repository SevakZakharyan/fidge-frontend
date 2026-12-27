import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface TradeChainState {
  chainLocalId: string;
}

const initialState: TradeChainState = {
  chainLocalId: "all-networks",
};

const tradeChainSlice = createSlice({
  name: "tradeChain",
  initialState: initialState,
  reducers: {
    setChain: (state, action: PayloadAction<{ chainLocalId: string }>) => {
      state.chainLocalId = action.payload.chainLocalId;
    },
  },
});

export const { setChain } = tradeChainSlice.actions;
export default tradeChainSlice.reducer;
