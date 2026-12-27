import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type AssetState = {
  logoUrl: string | null;
  symbol: string | null;
  contractAddress: string | null;
  chainId: number | null;
  amount: string;
  isTrusted: boolean | null;
};

type TradeAssetsState = {
  swapFrom: AssetState;
  swapTo: AssetState;
};

export type AssetPayload = Omit<AssetState, "isTrusted"> & {
  tabName: keyof TradeAssetsState;
  isTrusted?: boolean | null;
};

const EMPTY_ASSET: AssetState = {
  logoUrl: null,
  symbol: null,
  contractAddress: null,
  chainId: null,
  amount: "",
  isTrusted: null,
};

const initialState: TradeAssetsState = {
  swapFrom: EMPTY_ASSET,
  swapTo: EMPTY_ASSET,
};

const tradeAssetsSlice = createSlice({
  name: "tradeAssets",
  initialState,
  reducers: {
    clearData: (state, action: PayloadAction<Pick<AssetPayload, "tabName">>) => {
      state[action.payload.tabName] = EMPTY_ASSET;
    },
    setAsset: (state, action: PayloadAction<AssetPayload>) => {
      const { tabName, ...asset } = action.payload;
      state[tabName] = { ...asset, amount: asset.amount ?? "", isTrusted: asset.isTrusted ?? null };
    },
    setAmount: (state, action: PayloadAction<Pick<AssetPayload, "tabName" | "amount">>) => {
      const { tabName, amount } = action.payload;
      state[tabName].amount = amount;
    },
  },
});

export const { setAsset, setAmount, clearData } = tradeAssetsSlice.actions;
export default tradeAssetsSlice.reducer;
