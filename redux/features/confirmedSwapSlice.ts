import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface SwapState {
  state: null | "loading" | "requested" | "success" | "error";
}

interface ConfirmedSwap extends SwapState {
  message: string;
}

export const initialState: ConfirmedSwap = {
  state: null,
  message: "",
};

const confirmedSwapSlice = createSlice({
  name: "confirmedSwap",
  initialState,
  reducers: {
    setLoading: (state) => {
      state.state = "loading";
      state.message = "";
    },
    setDefaultState: (state) => {
      state.state = null;
      state.message = "";
    },
    setError: (state, action: PayloadAction<string | undefined>) => {
      state.state = "error";
      state.message = action.payload || "";
    },
    setSuccess: (state) => {
      state.state = "success";
      state.message = "";
    },
    setRequested: (state, action: PayloadAction<string | undefined>) => {
      state.state = "requested";
      state.message = action.payload || "";
    },
  },
});

export const { setLoading, setDefaultState, setError, setSuccess, setRequested } =
  confirmedSwapSlice.actions;
export default confirmedSwapSlice.reducer;
