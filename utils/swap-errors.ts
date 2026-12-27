/**
 * Classify a raw swap-execution error (EVM revert or Solana SendTransactionError + program logs)
 * into an actionable category, so the UI can show a specific, recoverable message instead of a
 * generic "something went wrong". Pure and testable — no guessing at call sites.
 */
type SwapErrorCategory = "slippage" | "expired" | "insufficientFunds" | "rejected" | "unknown";

/** Flatten an error (message + any attached Solana program logs) into one lowercased string. */
function errorText(error: unknown): string {
  if (error === null || error === undefined) return "";

  const parts: string[] = [];
  if (error instanceof Error) {
    parts.push(error.message);
  } else if (typeof error === "string") {
    parts.push(error);
  } else if (typeof error === "object") {
    const e = error as Record<string, unknown>;
    if (typeof e.message === "string") parts.push(e.message);
    // Solana SendTransactionError carries the program logs separately.
    if (Array.isArray(e.logs)) parts.push(e.logs.join("\n"));
    if (parts.length === 0) {
      try {
        parts.push(JSON.stringify(error));
      } catch {
        /* ignore */
      }
    }
  }

  return parts.join("\n").toLowerCase();
}

/** What wallets (EIP-1193) and ethers put in `code` when the user declines a request. */
const USER_REJECTION_CODES = [4001, "ACTION_REJECTED"];

export function classifySwapError(error: unknown): SwapErrorCategory {
  if (USER_REJECTION_CODES.includes(Object(error).code)) return "rejected";

  const msg = errorText(error);

  // Slippage: on-chain minimum-out guard. Titan/Anchor `LessThanMinimumAmountOut` = error 6008 =
  // 0x1778; EVM aggregators use "INSUFFICIENT_OUTPUT_AMOUNT" / "Too little received".
  if (
    // Titan aggregator: LessThanMinimumAmountOut = 6008 = 0x1778
    msg.includes("lessthanminimumamountout") ||
    msg.includes("0x1778") ||
    // Magpie router: InsufficientAmountOut = 6006 = 0x1776
    msg.includes("insufficientamountout") ||
    msg.includes("insufficient amount out") ||
    msg.includes("0x1776") ||
    // Generic / EVM aggregators
    msg.includes("amount less than minimum") ||
    msg.includes("minimum amount") ||
    msg.includes("insufficient_output_amount") ||
    msg.includes("too little received") ||
    msg.includes("slippage")
  ) {
    return "slippage";
  }

  // Expired: Solana blockhash aged out, or EVM deadline passed.
  if (
    msg.includes("block height exceeded") ||
    msg.includes("blockhash not found") ||
    msg.includes("transaction expired") ||
    msg.includes("deadline") ||
    msg.includes("expired")
  ) {
    return "expired";
  }

  // Insufficient balance (incl. fees).
  if (
    msg.includes("insufficient funds") ||
    msg.includes("insufficient lamports") ||
    msg.includes("debit an account but found no record of a prior credit") ||
    msg.includes("insufficient balance")
  ) {
    return "insufficientFunds";
  }

  // User dismissed the wallet prompt.
  if (
    msg.includes("user rejected") ||
    msg.includes("user denied") ||
    msg.includes("rejected the request") ||
    msg.includes("modal closed")
  ) {
    return "rejected";
  }

  return "unknown";
}
