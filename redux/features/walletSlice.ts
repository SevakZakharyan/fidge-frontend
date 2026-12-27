import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { isLikelyTonAddress } from "@/utils/cross-chain-receiver-address";

export type ChainType = "evm" | "solana" | "ton";

/** Wallet connectors the app supports. TON is served by TON Connect (Tonkeeper et al.), separate from the EVM/Solana connectors. */
export type WalletProviderName = "MetaMask" | "WalletConnect" | "TonConnect";

export interface WalletAccount {
  address: string;
  chainType: ChainType;
  provider: WalletProviderName;
}

export interface WalletToken {
  tokenAddress: string | null; // null for native tokens
  name: string;
  symbol: string;
  logo: string;
  thumbnail: string;
  decimals: number;

  balance: string;
  balanceFormatted: string;

  // Token properties
  possibleSpam: boolean;
  verifiedContract: boolean;
  nativeToken: boolean;

  /**
   * Whether the backend's catalog lists this token. Unlike `verifiedContract` it covers every
   * chain.
   */
  catalogTrust?: "trusted" | "blocked" | "unlisted";

  // Price information
  usdPrice: number;
  usdPrice24hrPercentChange: number;
  usdPrice24hrUsdChange: number;
  usdValue: string;
  usdValue24hrUsdChange: number | null;

  // Portfolio metrics
  portfolioPercentage: number;

  // Supply information
  totalSupply: string | null;
  totalSupplyFormatted: string | null;
  percentageRelativeToTotalSupply: number | null;

  // Chain information
  chainHexId: string;
  chainLocalId: string;
}

export interface WalletState {
  walletAddress: string;
  balance: string | null;
  walletAssets: WalletToken[];
  provider: WalletProviderName | null;
  activeChainType: ChainType;
  accounts: WalletAccount[];
}

const initialState: WalletState = {
  walletAddress: "",
  balance: null,
  walletAssets: [],
  provider: null,
  activeChainType: "evm",
  accounts: [],
};

const walletSlice = createSlice({
  name: "wallet",
  initialState,
  reducers: {
    setWalletAddress: (
      state,
      action: PayloadAction<{
        walletAddress: string;
        provider: WalletProviderName;
        chainType?: ChainType;
      }>
    ) => {
      const { walletAddress, provider, chainType } = action.payload;
      state.walletAddress = walletAddress;
      state.provider = provider;

      // Accounts belong to one wallet at a time, so another provider replaces them.
      state.accounts = state.accounts.filter((a) => a.provider === provider);

      // Without an explicit chain type, guess it from the address.
      if (chainType) {
        state.activeChainType = chainType;

        return;
      }

      const addr = walletAddress;
      const evmAcc = state.accounts.find((a) => a.chainType === "evm");
      const solAcc = state.accounts.find((a) => a.chainType === "solana");
      const tonAcc = state.accounts.find((a) => a.chainType === "ton");

      if (tonAcc && addr === tonAcc.address) {
        state.activeChainType = "ton";
      } else if (solAcc && addr === solAcc.address) {
        state.activeChainType = "solana";
      } else if (evmAcc && addr.toLowerCase() === evmAcc.address.toLowerCase()) {
        state.activeChainType = "evm";
      } else if (addr.startsWith("0x")) {
        state.activeChainType = "evm";
      } else if (isLikelyTonAddress(addr)) {
        state.activeChainType = "ton";
      } else if (addr.length > 0) {
        state.activeChainType = "solana";
      }
    },
    setBalance: (state, action: PayloadAction<string>) => {
      state.balance = action.payload;
    },
    setWalletAssets: (state, action: PayloadAction<WalletToken[]>) => {
      state.walletAssets = action.payload;
    },
    addAccount: (state, action: PayloadAction<WalletAccount>) => {
      // Same single-wallet invariant as setWalletAddress: an account from a different
      // provider starts a new wallet session, so the previous wallet's accounts go.
      state.accounts = state.accounts.filter((a) => a.provider === action.payload.provider);

      const idx = state.accounts.findIndex((a) => a.chainType === action.payload.chainType);
      if (idx === -1) {
        state.accounts.push(action.payload);
      } else {
        state.accounts[idx] = action.payload;
      }
    },
    switchActiveChain: (state, action: PayloadAction<ChainType>) => {
      const account = state.accounts.find((a) => a.chainType === action.payload);
      if (account) {
        state.activeChainType = action.payload;
        state.walletAddress = account.address;
        state.provider = account.provider;
        state.balance = null;
        state.walletAssets = [];
      }
    },
    disconnect: (state) => {
      state.balance = null;
      state.walletAddress = "";
      state.walletAssets = [];
      state.provider = null;
      state.activeChainType = "evm";
      state.accounts = [];
    },
  },
});

export const {
  setWalletAddress,
  setBalance,
  setWalletAssets,
  addAccount,
  switchActiveChain,
  disconnect,
} = walletSlice.actions;
export default walletSlice.reducer;
