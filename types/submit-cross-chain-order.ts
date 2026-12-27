export interface SubmitCrossChainOrderBody {
  order: Record<string, unknown>;
  signature: string;
  srcChainId: number;
  quoteId: string;
  sh: string[];
  dstChainId?: number;
  extension?: string;
}

/**
 * Sent after selling a native token. The transaction has opened the order already, so the backend
 * needs no order or signature.
 */
export interface SubmitCrossChainNativeOrderBody {
  quoteId: string;
  srcChainId: number;
  executionMode: "onchain-tx";
}
