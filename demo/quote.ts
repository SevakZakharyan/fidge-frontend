import BigNumber from "bignumber.js";

import { DEMO_NETWORK_COST_USD } from "@/demo/data/chains";
import {
  demoTokenKey,
  findDemoToken,
  findDemoTokenByKey,
  type DemoToken,
} from "@/demo/data/tokens";
import type { SwapQuoteRequest, SwapQuote } from "@/services/api/swapQuote";
import { SOLANA_CHAIN_ID } from "@/shared";
import { isDestChainDisabledForSource } from "@/utils/dest-chain-visibility";

const FEE_PERCENT = 0.25;
const AUTO_SLIPPAGE_PERCENT = { sameChain: 0.5, crossChain: 1 };
const MIN_TRADE_USD = { sameChain: "0.1", crossChain: "2" };
const MAX_TRADE_USD = 250_000;
/** Trade size at which the simulated price impact would reach 100%. */
const POOL_DEPTH_USD = 5_000_000;

type DemoQuoteRequest = Pick<
  SwapQuoteRequest,
  | "swapFromContractAddress"
  | "swapToContractAddress"
  | "swapFromAmount"
  | "fromChainId"
  | "toChainId"
  | "maxSlippage"
  | "autoMaxSlippage"
>;

/** The flags `useSwapQuote` already understands on a non-2xx quote. */
export interface DemoQuoteError {
  smallAmount?: boolean;
  maxImpactReached?: boolean;
  tokenNotSupported?: boolean;
  quoteEstimationError?: boolean;
  routeTemporarilyUnavailable?: boolean;
}

type DemoQuoteResult =
  | { ok: true; quote: SwapQuote; fromToken: DemoToken; toToken: DemoToken }
  | { ok: false; error: DemoQuoteError };

const parsePositiveAmount = (amount: string): BigNumber | null => {
  if (!/^\d*\.?\d+$|^\d+\.$/.test(String(amount))) {
    return null;
  }

  const parsedAmount = new BigNumber(String(amount));

  return parsedAmount.gt(0) ? parsedAmount : null;
};

const roundDown = (value: BigNumber, decimals: number): string =>
  new BigNumber(value.toFixed(decimals, BigNumber.ROUND_DOWN)).toFixed();

/** Same-chain network cost in the chain's native token. */
export const demoNetworkCost = (platform: string): BigNumber => {
  const nativeToken = findDemoTokenByKey(demoTokenKey(platform, "native"));

  if (!nativeToken) {
    return new BigNumber(0);
  }

  const networkCost = new BigNumber(DEMO_NETWORK_COST_USD[platform]).div(nativeToken.usdPrice);

  return new BigNumber(networkCost.toFixed(nativeToken.decimals, BigNumber.ROUND_DOWN));
};

export const buildDemoQuote = (request: DemoQuoteRequest): DemoQuoteResult => {
  const fromToken = findDemoToken(request.fromChainId, request.swapFromContractAddress);
  const toToken = findDemoToken(request.toChainId, request.swapToContractAddress);

  if (!fromToken || !toToken) {
    return { ok: false, error: { tokenNotSupported: true } };
  }

  if (isDestChainDisabledForSource(request.fromChainId, request.toChainId)) {
    return { ok: false, error: { routeTemporarilyUnavailable: true } };
  }

  const amount = parsePositiveAmount(request.swapFromAmount);

  if (!amount) {
    return { ok: false, error: { quoteEstimationError: true } };
  }

  const routeKind = request.fromChainId === request.toChainId ? "sameChain" : "crossChain";
  const sellUsd = amount.times(fromToken.usdPrice);

  if (sellUsd.lt(MIN_TRADE_USD[routeKind])) {
    return { ok: false, error: { smallAmount: true } };
  }

  if (sellUsd.gt(MAX_TRADE_USD)) {
    return { ok: false, error: { maxImpactReached: true } };
  }

  const feeUsd = sellUsd.times(FEE_PERCENT).div(100);
  const priceImpact = sellUsd.div(POOL_DEPTH_USD);
  const receivedAmount = sellUsd
    .minus(feeUsd)
    .times(new BigNumber(1).minus(priceImpact))
    .div(toToken.usdPrice);

  const customSlippage = Number(request.maxSlippage);
  const slippagePercent =
    request.autoMaxSlippage || !(customSlippage > 0)
      ? AUTO_SLIPPAGE_PERCENT[routeKind]
      : customSlippage;
  const minimumReceive = receivedAmount.times(new BigNumber(100).minus(slippagePercent)).div(100);
  // The original gateway reported gas in the smallest unit: wei on EVM, lamports on Solana.
  const nativeDecimals = request.fromChainId === SOLANA_CHAIN_ID ? 9 : 18;
  const networkCostRaw = demoNetworkCost(fromToken.platform)
    .times(new BigNumber(10).pow(nativeDecimals))
    .toFixed(0);

  return {
    ok: true,
    fromToken,
    toToken,
    quote: {
      quoteId: null,
      destAmount: roundDown(receivedAmount, toToken.decimals),
      srcUsdAmount: sellUsd.toFixed(2),
      networkCostUsd: DEMO_NETWORK_COST_USD[fromToken.platform],
      gasCost: networkCostRaw,
      gasCostInNativeToken: networkCostRaw,
      fee: feeUsd.toFixed(4),
      feePercent: FEE_PERCENT,
      qSource: 0,
      maxSlippage: slippagePercent,
      minimumReceive: roundDown(minimumReceive, toToken.decimals),
      maxSlippagePercent: slippagePercent,
    },
  };
};
