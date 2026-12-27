import type { SwapFailureFlags } from "@/types/swap";

type Quantity = string | number | null;

export interface EvmTransactionRequest {
  to?: string;
  from?: string;
  data?: string;
  value?: Quantity;
  gas?: Quantity;
  gasPrice?: Quantity;
}

interface TonSwapMessage {
  targetAddress: string;
  sendAmountInNanoTon: string;
  payloadHex?: string;
  jettonWalletStateInitHex?: string;
}

/** What the backend returns for a swap. Which fields are set depends on the route. */
export interface SwapCallData extends SwapFailureFlags {
  /** Key under which the swap is recorded once it is on-chain. */
  swapIntentId?: string | null;

  /** Same-chain EVM swap, or a native cross-chain sell: a transaction to send as is. */
  tx?: EvmTransactionRequest;

  /** The gateway needs a Permit2 signature before it can build `tx`. */
  permitRequired?: boolean;
  permitId?: string;
  permitData?: unknown;
  approval?: EvmTransactionRequest;

  /** Cross-chain swap. */
  executionMode?: string;
  chainId?: number;
  quoteId?: string;
  orderHash?: string;
  /** Secret hashes; their number decides between a single and a split fill. */
  sh?: string[];
  extension?: string;
  typedData?: { message: Record<string, unknown> };
  order?: Record<string, unknown>;

  /** TON swap. */
  ton?: { messages?: TonSwapMessage[] };
}
