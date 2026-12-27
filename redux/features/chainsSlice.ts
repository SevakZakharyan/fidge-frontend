import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Chain } from "@/shared";

interface ChainsState {
  chains: Record<string, Chain>;
}

const initialState: ChainsState = {
  chains: {},
};

const chainsSlice = createSlice({
  name: "chains",
  initialState,
  reducers: {
    setChains: (state, action: PayloadAction<Record<string, Chain>>) => {
      state.chains = action.payload;
    },
  },
});

export const { setChains } = chainsSlice.actions;
export default chainsSlice.reducer;
