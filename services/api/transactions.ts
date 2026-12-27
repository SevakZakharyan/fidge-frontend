import type {
  SubmitCrossChainNativeOrderBody,
  SubmitCrossChainOrderBody,
} from "@/types/submit-cross-chain-order";
import type { SwapParams } from "@/types/swap";
import type { EvmTransactionRequest, SwapCallData } from "@/types/swap-calldata";

const HTTP_CREATED = 201;
const HTTP_GONE = 410;

const transactionUrl = (path: string): string =>
  `${process.env.NEXT_PUBLIC_API_BASE_URL}/transaction/${path}`;

const postJson = (path: string, body: unknown): Promise<Response> =>
  fetch(transactionUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** The contract that has to be allowed to spend a token before it can be swapped. */
export const fetchTrustedSpender = async (chainId: number): Promise<string> => {
  const response = await fetch(transactionUrl(`${chainId}/trusted/spender`));
  const { address } = await response.json();

  return address;
};

type ApprovalResponse =
  | { transaction: EvmTransactionRequest; errorMessage?: undefined }
  | { transaction: null; errorMessage?: string };

/** The transaction that approves a token for swapping, or the reason the backend cannot build it. */
export const fetchApprovalTransaction = async (
  chainId: number,
  tokenAddress: string
): Promise<ApprovalResponse> => {
  const response = await postJson(`${chainId}/approve/transaction`, { tokenAddress });
  const body = await response.json();

  if (!response.ok || !body || body.error) {
    return { transaction: null, errorMessage: body?.message || body?.description };
  }

  return { transaction: body };
};

/** @throws the backend's error body, whose flags say what went wrong. */
export const fetchSwapCallData = async (params: SwapParams): Promise<SwapCallData> => {
  const receiverAddress = params.receiverAddress?.trim();

  const response = await postJson("swap-calldata", {
    swapToContractAddress: params.swapToContractAddress,
    swapFromContractAddress: params.swapFromContractAddress,
    swapFromAmount: params.swapFromAmount,
    swapToAmount: params.swapToAmount,
    fromChainId: Number(params.fromChainId),
    toChainId: Number(params.toChainId),
    maxSlippage: Number(params.maxSlippage),
    autoMaxSlippage: params.autoMaxSlippage,
    transactionDeadline: Number(params.transactionDeadline),
    ...(params.walletAddress && { walletAddress: params.walletAddress }),
    ...(receiverAddress && { receiverAddress }),
  });
  const body = await response.json();

  if (!response.ok) throw body;

  return body;
};

/**
 * Exchanges a signed Permit2 challenge for the swap transaction. Returns `null` when the quote behind
 * the permit has expired, which means asking for a new quote and signing again.
 */
export const fetchPermitSwapCallData = async (
  permitId: string,
  signature: string
): Promise<SwapCallData | null> => {
  const response = await postJson("swap-permit-calldata", { permitId, signature });
  const body = await response.json();

  if (response.status === HTTP_GONE && body?.permitExpired) return null;
  if (!response.ok) throw body;

  return body;
};

/** Adds a swap to the user's history. Never throws: the swap itself has already gone through. */
export const recordSwap = async (swapIntentId: string, externalId?: string): Promise<void> => {
  try {
    await postJson("record-swap", { swapIntentId, ...(externalId && { externalId }) });
  } catch (error) {
    console.error("Failed to record swap history", error);
  }
};

/** Resolves to whether the backend accepted the order. */
export const submitCrossChainOrder = async (
  order: SubmitCrossChainOrderBody | SubmitCrossChainNativeOrderBody
): Promise<boolean> => {
  try {
    const response = await postJson("submit-cross-chain-order", order);

    return response.status === HTTP_CREATED;
  } catch (error) {
    console.error("Failed to submit the cross-chain order", error);

    return false;
  }
};
