import BigNumber from "bignumber.js";

import { demoTokenKey, type DemoToken } from "@/demo/data/tokens";
import { demoNetworkCost } from "@/demo/quote";

const DEMO_STATE_STORAGE_KEY = "fidge-demo-state";
const MAX_HISTORY_ITEMS = 50;
const HOUR_MS = 3_600_000;
const SETTLEMENT_MS = { sameChain: 5_000, crossChain: 18_000 };

interface TokenAmount {
  tokenKey: string;
  amount: string;
}

export interface DemoActivity {
  kind: "swap" | "send" | "receive";
  hash: string;
  timestamp: number;
  outgoing?: TokenAmount;
  incoming?: TokenAmount;
}

interface DemoSwap {
  hash: string;
  submittedAt: number;
  settlesAt: number;
  settled: boolean;
  outgoing: TokenAmount;
  incoming: TokenAmount;
}

export interface DemoState {
  balances: Record<string, string>;
  approvedTokens: string[];
  activity: DemoActivity[];
  swaps: Record<string, DemoSwap>;
}

const STARTING_BALANCES: [platform: string, contractAddress: string, amount: string][] = [
  ["ethereum", "native", "2.4815"],
  ["ethereum", "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", "4250.75"],
  ["ethereum", "0x2260fac5e5542a773aa44fbcfedf7c193bc2c599", "0.0512"],
  ["ethereum", "0x514910771af9ca656af840dff83e8264ecf986ca", "85"],
  ["polygon-pos", "native", "1250.5"],
  ["polygon-pos", "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359", "890.2"],
  ["binance-smart-chain", "native", "3.15"],
  ["binance-smart-chain", "0x55d398326f99059ff775485246999027b3197955", "1520"],
  ["arbitrum-one", "native", "0.85"],
  ["arbitrum-one", "0xaf88d065e77c8cc2239327c5edb3a432268e5831", "2100"],
  ["base", "native", "0.42"],
  ["base", "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", "640"],
  ["avalanche", "native", "28.4"],
  ["optimistic-ethereum", "native", "0.31"],
  ["xdai", "native", "120"],
  ["solana", "native", "14.62"],
  ["solana", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "1180.4"],
  ["solana", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", "325"],
  ["the-open-network", "native", "215.3"],
  ["the-open-network", "EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs", "480"],
];

const tokenAmount = (platform: string, contractAddress: string, amount: string): TokenAmount => ({
  tokenKey: demoTokenKey(platform, contractAddress),
  amount,
});

const buildStartingActivity = (now: number): DemoActivity[] => [
  {
    kind: "swap",
    hash: "0xdemo01",
    timestamp: now - 20 * HOUR_MS,
    outgoing: tokenAmount("ethereum", "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", "1904"),
    incoming: tokenAmount("ethereum", "0x514910771af9ca656af840dff83e8264ecf986ca", "84.7875"),
  },
  {
    kind: "swap",
    hash: "demo02",
    timestamp: now - 31 * HOUR_MS,
    outgoing: tokenAmount("solana", "native", "2.5"),
    incoming: tokenAmount("solana", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "469.8225"),
  },
  {
    kind: "receive",
    hash: "demo03",
    timestamp: now - 46 * HOUR_MS,
    incoming: tokenAmount("the-open-network", "native", "120"),
  },
  {
    kind: "receive",
    hash: "0xdemo04",
    timestamp: now - 52 * HOUR_MS,
    incoming: tokenAmount("arbitrum-one", "native", "0.85"),
  },
  {
    kind: "send",
    hash: "0xdemo05",
    timestamp: now - 97 * HOUR_MS,
    outgoing: tokenAmount("polygon-pos", "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359", "150"),
  },
];

export const createDemoState = (now: number): DemoState => ({
  balances: Object.fromEntries(
    STARTING_BALANCES.map(([platform, contractAddress, amount]) => [
      demoTokenKey(platform, contractAddress),
      amount,
    ])
  ),
  approvedTokens: [],
  activity: buildStartingActivity(now),
  swaps: {},
});

const keyOf = (token: DemoToken): string => demoTokenKey(token.platform, token.contractAddress);

const balanceOf = (state: DemoState, tokenKey: string): BigNumber =>
  new BigNumber(state.balances[tokenKey] ?? "0");

const withBalanceChange = (state: DemoState, tokenKey: string, change: BigNumber): DemoState => {
  const nextBalance = balanceOf(state, tokenKey).plus(change);

  return {
    ...state,
    balances: { ...state.balances, [tokenKey]: nextBalance.gt(0) ? nextBalance.toFixed() : "0" },
  };
};

const withActivity = (state: DemoState, activity: DemoActivity): DemoState => ({
  ...state,
  activity: [activity, ...state.activity].slice(0, MAX_HISTORY_ITEMS),
});

export const canAfford = (
  state: DemoState,
  token: DemoToken,
  amount: string,
  networkCost: BigNumber
): boolean => {
  const nativeKey = demoTokenKey(token.platform, "native");
  const spentFromNative = keyOf(token) === nativeKey ? networkCost.plus(amount) : networkCost;

  return (
    balanceOf(state, keyOf(token)).gte(amount) && balanceOf(state, nativeKey).gte(spentFromNative)
  );
};

const spend = (
  state: DemoState,
  token: DemoToken,
  amount: string,
  networkCost: BigNumber
): DemoState =>
  withBalanceChange(
    withBalanceChange(state, keyOf(token), new BigNumber(amount).negated()),
    demoTokenKey(token.platform, "native"),
    networkCost.negated()
  );

export const hasTokenApproval = (state: DemoState, token: DemoToken): boolean =>
  state.approvedTokens.includes(keyOf(token));

export const approveToken = (state: DemoState, token: DemoToken): DemoState => ({
  ...state,
  approvedTokens: hasTokenApproval(state, token)
    ? state.approvedTokens
    : [...state.approvedTokens, keyOf(token)],
});

interface SubmitSwapParams {
  swapIntentId: string;
  hash: string;
  fromToken: DemoToken;
  toToken: DemoToken;
  fromAmount: string;
  toAmount: string;
  networkCost: BigNumber;
  now: number;
}

/** Takes the sold tokens right away; the bought tokens arrive when the swap settles. */
export const submitSwap = (state: DemoState, params: SubmitSwapParams): DemoState => {
  const isCrossChain = params.fromToken.platform !== params.toToken.platform;

  return {
    ...spend(state, params.fromToken, params.fromAmount, params.networkCost),
    swaps: {
      ...state.swaps,
      [params.swapIntentId]: {
        hash: params.hash,
        submittedAt: params.now,
        settlesAt: params.now + (isCrossChain ? SETTLEMENT_MS.crossChain : SETTLEMENT_MS.sameChain),
        settled: false,
        outgoing: { tokenKey: keyOf(params.fromToken), amount: params.fromAmount },
        incoming: { tokenKey: keyOf(params.toToken), amount: params.toAmount },
      },
    },
  };
};

export const settleDueSwaps = (state: DemoState, now: number): DemoState =>
  Object.entries(state.swaps).reduce((current, [swapIntentId, swap]) => {
    if (swap.settled || now < swap.settlesAt) {
      return current;
    }

    const credited = withBalanceChange(
      current,
      swap.incoming.tokenKey,
      new BigNumber(swap.incoming.amount)
    );

    return withActivity(
      { ...credited, swaps: { ...credited.swaps, [swapIntentId]: { ...swap, settled: true } } },
      {
        kind: "swap",
        hash: swap.hash,
        timestamp: swap.submittedAt,
        outgoing: swap.outgoing,
        incoming: swap.incoming,
      }
    );
  }, state);

interface SendParams {
  hash: string;
  token: DemoToken;
  amount: string;
  now: number;
}

export const sendTokens = (state: DemoState, { hash, token, amount, now }: SendParams): DemoState =>
  withActivity(spend(state, token, amount, demoNetworkCost(token.platform)), {
    kind: "send",
    hash,
    timestamp: now,
    outgoing: { tokenKey: keyOf(token), amount },
  });

const listeners = new Set<() => void>();
let inMemoryState: DemoState | null = null;

const notifyListeners = (): void => listeners.forEach((listener) => listener());

const readStoredState = (): DemoState | null => {
  try {
    const storedState = JSON.parse(localStorage.getItem(DEMO_STATE_STORAGE_KEY) ?? "null");

    return storedState?.balances &&
      storedState?.activity &&
      storedState?.swaps &&
      storedState?.approvedTokens
      ? storedState
      : null;
  } catch {
    return inMemoryState;
  }
};

const saveState = (state: DemoState): void => {
  inMemoryState = state;

  try {
    localStorage.setItem(DEMO_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be blocked or full; the in-memory copy keeps this visit working.
  }
};

/** Current demo state with every swap that has reached its settlement time already applied. */
export const getDemoState = (now: number = Date.now()): DemoState => {
  const storedState = readStoredState();
  const state = storedState ?? createDemoState(now);
  const settledState = settleDueSwaps(state, now);

  if (settledState !== storedState) {
    saveState(settledState);
  }

  if (settledState !== state) {
    notifyListeners();
  }

  return settledState;
};

export const updateDemoState = (update: (state: DemoState) => DemoState): void => {
  saveState(update(getDemoState()));
  notifyListeners();
};

export const subscribeToDemoState = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

/** Returns the visitor to a first visit, keeping only their theme and language. */
export const resetDemoData = (): void => {
  inMemoryState = null;

  try {
    [DEMO_STATE_STORAGE_KEY, "persist:root", "favoriteAssets"].forEach((key) =>
      localStorage.removeItem(key)
    );
  } catch {
    // Nothing was stored, so there is nothing to clear.
  }

  window.location.assign(window.location.pathname);
};
