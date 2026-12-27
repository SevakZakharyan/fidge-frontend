export interface SwapQuote {
  quoteId: string | null;
  destAmount: string;
  srcUsdAmount: string;
  networkCostUsd: string;
  gasCost: string;
  gasCostInNativeToken: string;
  /** Solana only: the part of the network cost that comes back, in SOL. Set when SOL is bought. */
  refundableNetworkCostInNativeToken?: string;
  fee: string | null;
  feePercent: number;
  qSource: number;
  maxSlippage: number;
  minimumReceive: string;
  maxSlippagePercent: number;
}

export interface SwapQuoteRequest {
  swapToContractAddress: string;
  swapFromContractAddress: string;
  swapFromAmount: string;
  swapToAmount: string;
  fromChainId: number;
  toChainId: number;
  maxSlippage: number;
  autoMaxSlippage: boolean;
  transactionDeadline: number;
  walletAddress?: string;
  /** Required for EVM ↔ Solana cross-chain swaps: destination wallet on the receiving chain. */
  receiverAddress?: string;
}

export const fetchSwapQuote = async (payload: SwapQuoteRequest): Promise<SwapQuote> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/transaction/quote-swap`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const responseDetails = await response.json();

  if (!response.ok) {
    throw { ...responseDetails, status: response.status };
  }

  return responseDetails;
};
