export enum SwapStatus {
  IDLE = "",
  PREPARING = "preparing",
  REQUESTED = "requested",
  LOADING = "loading",
  SUCCESS = "success",
  ERROR = "error",
}

export interface StatusUpdate {
  status: SwapStatus;
  message?: string;
}

export interface SwapParams {
  swapFromContractAddress: string;
  swapToContractAddress: string;
  swapFromAmount: string;
  swapToAmount: string;
  fromChainId: number;
  toChainId: number;
  maxSlippage: number;
  autoMaxSlippage: boolean;
  walletAddress: string;
  transactionDeadline: number;
  /** EVM ↔ Solana cross-chain: recipient on the destination chain. */
  receiverAddress?: string;
}

/** Why a swap did not go through. Each flag has its own message or recovery step in the UI. */
export interface SwapFailureFlags {
  smallAmount?: boolean;
  tokenNotSupported?: boolean;
  quoteEstimationError?: boolean;
  maxImpactReached?: boolean;
  /** The price moved past the slippage tolerance. */
  slippageExceeded?: boolean;
  /** The quote or its deadline aged out before the transaction landed. */
  expired?: boolean;
  /** The balance does not cover the swap plus network fees. */
  insufficientFunds?: boolean;
  /** The route cannot take the native token; the UI switches to the wrapped one instead. */
  nativeCrossChainUnsupported?: boolean;
  /** The backend can switch EVM ↔ Solana swaps off. */
  routeTemporarilyUnavailable?: boolean;
  uncaughtError?: boolean;
}

export interface SwapExecuteResult extends SwapFailureFlags {
  success: boolean;
  /** Source chain of a route that cannot take the native token. */
  chainId?: number;
  /** Key of the swap in the backend, used to follow its status. */
  swapIntentId?: string | null;
  /** On-chain reference: transaction hash on one chain, order hash across chains. */
  externalId?: string | null;
  /** Cross-chain swaps only. */
  orderHash?: string | null;
}

export interface SendTokenParams {
  tokenAddress: string | null;
  recipientAddress: string;
  amount: string;
  chainId: number;
  decimals?: number;
  /** Called once the transaction is signed and sent, before it is confirmed. */
  onSubmitted?: () => void;
}
