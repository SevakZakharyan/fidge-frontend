import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistReducer, type Storage } from "redux-persist";
import createWebStorage from "redux-persist/lib/storage/createWebStorage";
import tradeAssetsReducer from "@/redux/features/tradeAssetsSlice";
import tradeChainReducer from "@/redux/features/tradeChainSlice";
import swapQuoteDetailsSlice from "@/redux/features/swapQuoteDetailsSlice";
import tradeSwapSettingsReducer from "@/redux/features/tradeSwapSettingsSlice";
import confirmedSwapReducer from "@/redux/features/confirmedSwapSlice";
import expireReducer from "redux-persist-expire";
import chainsReducer from "@/redux/features/chainsSlice";
import walletReducer from "@/redux/features/walletSlice";
import swapQuoteSettingsSlice from "@/redux/features/swapQuoteSettingsSlice";
import swapTourReducer from "@/redux/features/swapTourSlice";
import swapTrackerReducer from "@/redux/features/swapTrackerSlice";

/** Stands in for the browser's storage while a page is rendered on the server. */
const noopStorage: Storage = {
  getItem: () => Promise.resolve(null),
  setItem: () => Promise.resolve(),
  removeItem: () => Promise.resolve(),
};

const storage = typeof window === "undefined" ? noopStorage : createWebStorage("local");

const rootReducer = combineReducers({
  chains: chainsReducer,
  tradeChain: tradeChainReducer,
  tradeAssets: tradeAssetsReducer,
  swapQuoteDetails: swapQuoteDetailsSlice,
  swapQuoteSettings: swapQuoteSettingsSlice,
  tradeSwapSettings: tradeSwapSettingsReducer,
  confirmedSwap: confirmedSwapReducer,
  swapTour: swapTourReducer,
  swapTracker: swapTrackerReducer,
  wallet: walletReducer,
});

const expireConfig = {
  key: "wallet",
  expireSeconds: 7200,
  expiredState: {
    walletAddress: "",
    balance: null,
    provider: null,
    walletAssets: [],
    activeChainType: "evm",
    accounts: [],
  },
  autoExpire: true,
};

// Finished swaps are removed while the app is open. This covers an app that was closed for long.
const swapTrackerExpireConfig = {
  key: "swapTracker",
  expireSeconds: 86400,
  expiredState: { swaps: {} },
  autoExpire: true,
};

const persistConfig = {
  key: "root",
  storage,
  transforms: [
    expireReducer("wallet", expireConfig),
    expireReducer("swapTracker", swapTrackerExpireConfig),
  ],
  whitelist: ["wallet", "swapTracker"],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const makeStore = () => {
  return configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }),
  });
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
