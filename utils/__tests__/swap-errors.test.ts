import { describe, it, expect } from "vitest";

import { classifySwapError } from "../swap-errors";

describe("classifySwapError", () => {
  it("classifies the reported Titan LessThanMinimumAmountOut (0x1778) as slippage", () => {
    // The exact shape thrown by Solana web3.js: message + logs array.
    const err = Object.assign(
      new Error("Simulation failed. Transaction simulation failed: custom program error: 0x1778."),
      {
        logs: [
          "Program log: AnchorError thrown ... Error Code: LessThanMinimumAmountOut. Error Number: 6008. Error Message: Amount less than minimum specified.",
          "Program T1TANpTeScyeqVzzgNViGDNrkQ6qHz9KrSBS4aNXvGT failed: custom program error: 0x1778",
        ],
      }
    );
    expect(classifySwapError(err)).toBe("slippage");
  });

  it("classifies the Magpie InsufficientAmountOut (0x1776 / 6006) as slippage, not insufficientFunds", () => {
    const err = Object.assign(new Error("Simulation failed. custom program error: 0x1776."), {
      logs: [
        "Program log: AnchorError thrown in programs/magpie-router/src/instructions/swap.rs:123. Error Code: InsufficientAmountOut. Error Number: 6006. Error Message: Insufficient amount out.",
        "Program 2DAtv2URAcb9ZHVMHEB8E3TFBTk9PoNSYknjq8DVr69c failed: custom program error: 0x1776",
      ],
    });
    expect(classifySwapError(err)).toBe("slippage");
  });

  it.each([
    "INSUFFICIENT_OUTPUT_AMOUNT",
    "Too little received",
    "Amount less than minimum specified",
    "max slippage exceeded",
  ])('classifies "%s" as slippage', (m) => {
    expect(classifySwapError(new Error(m))).toBe("slippage");
  });

  it.each(["block height exceeded", "Blockhash not found", "Transaction expired"])(
    'classifies "%s" as expired',
    (m) => {
      expect(classifySwapError(new Error(m))).toBe("expired");
    }
  );

  it.each([
    "insufficient funds for rent",
    "insufficient lamports 100, need 200",
    "insufficient balance",
  ])('classifies "%s" as insufficientFunds', (m) => {
    expect(classifySwapError(new Error(m))).toBe("insufficientFunds");
  });

  it("classifies wallet dismissals as rejected", () => {
    expect(classifySwapError(new Error("User rejected the request"))).toBe("rejected");
  });

  it("returns unknown for unrecognized errors", () => {
    expect(classifySwapError(new Error("network timeout"))).toBe("unknown");
    expect(classifySwapError(null)).toBe("unknown");
    expect(classifySwapError({})).toBe("unknown");
  });

  it("reads Solana program logs even when the message is generic", () => {
    const err = { message: "Simulation failed.", logs: ["Error Code: LessThanMinimumAmountOut"] };
    expect(classifySwapError(err)).toBe("slippage");
  });

  it.each([4001, "ACTION_REJECTED"])("recognises a declined request by its code %s", (code) => {
    expect(classifySwapError({ code, message: "MetaMask Tx Signature" })).toBe("rejected");
  });
});
