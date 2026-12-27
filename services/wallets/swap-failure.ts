import type { SwapExecuteResult } from "@/types/swap";
import { classifySwapError } from "@/utils/swap-errors";

type FailureDetails = Omit<SwapExecuteResult, "success">;

/** A swap failure that already knows which message to show. */
export class SwapFailedError extends Error {
  constructor(
    /** Translation key, unless `isTranslated` says the backend supplied the text. */
    readonly userMessage: string,
    readonly details: FailureDetails = { uncaughtError: true },
    readonly isTranslated = false
  ) {
    super(userMessage);
    this.name = "SwapFailedError";
  }
}

const FAILURES_BY_CATEGORY = {
  slippage: {
    messageKey: "SwapConfirmation.messages.slippageExceeded",
    details: { slippageExceeded: true },
  },
  expired: {
    messageKey: "SwapConfirmation.messages.expired",
    details: { expired: true },
  },
  insufficientFunds: {
    messageKey: "SwapConfirmation.messages.insufficientFunds",
    details: { insufficientFunds: true },
  },
  rejected: {
    messageKey: "SwapConfirmation.messages.rejected.byUser",
    details: {},
  },
};

/** Finds the message and result flags for anything that can be thrown during a swap. */
export const toSwapFailure = (error: unknown): SwapFailedError => {
  if (error instanceof SwapFailedError) return error;

  // The backend answers a refused swap with a body that carries one of these flags.
  const body = Object(error);

  if (body.smallAmount) {
    return new SwapFailedError("SwapConfirmation.messages.rejected.smallAmount", {
      smallAmount: true,
    });
  }

  const category = classifySwapError(error);

  if (category !== "unknown") {
    const { messageKey, details } = FAILURES_BY_CATEGORY[category];

    return new SwapFailedError(messageKey, details);
  }

  if (body.tokenNotSupported || body.code === "TOKEN_NOT_SUPPORTED") {
    return new SwapFailedError("tokenNotSupported", { tokenNotSupported: true });
  }

  if (body.quoteEstimationError || body.code === "QUOTE_ESTIMATION_ERROR") {
    return new SwapFailedError("quoteEstimationError", { quoteEstimationError: true });
  }

  if (body.maxImpactReached) {
    return new SwapFailedError("TransactionDetails.maxImpact.warning", { maxImpactReached: true });
  }

  if (body.routeTemporarilyUnavailable) {
    return new SwapFailedError("evmSolanaCrossChainDisabled", {
      routeTemporarilyUnavailable: true,
    });
  }

  return new SwapFailedError("SwapConfirmation.status.error");
};

export const toChainSwitchFailure = (error: unknown): SwapFailedError =>
  new SwapFailedError(
    classifySwapError(error) === "rejected"
      ? "SwapConfirmation.chain.rejectedSwitchByUser"
      : "SwapConfirmation.chain.cantSwitch"
  );
