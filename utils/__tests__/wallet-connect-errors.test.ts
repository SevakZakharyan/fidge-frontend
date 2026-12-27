import { describe, it, expect } from "vitest";

import { isWalletUserRejection } from "../wallet-connect-errors";

describe("isWalletUserRejection", () => {
  it('treats AppKit "Modal closed" as a user cancellation (the reported bug)', () => {
    expect(isWalletUserRejection(new Error("Modal closed"))).toBe(true);
  });

  it.each([
    "Connection rejected",
    "User rejected the request",
    "User denied account authorization",
    "Modal closed",
    "User closed modal",
    "User cancelled the request",
    "Request reset",
  ])("treats %s as a user rejection", (message) => {
    expect(isWalletUserRejection(new Error(message))).toBe(true);
  });

  it("is case-insensitive", () => {
    expect(isWalletUserRejection(new Error("MODAL CLOSED"))).toBe(true);
  });

  it("treats null/undefined and empty dismissal objects as rejections", () => {
    expect(isWalletUserRejection(null)).toBe(true);
    expect(isWalletUserRejection(undefined)).toBe(true);
    expect(isWalletUserRejection({})).toBe(true);
  });

  it("does NOT swallow real connection failures", () => {
    expect(isWalletUserRejection(new Error("Network request failed"))).toBe(false);
    expect(isWalletUserRejection(new Error("Provider not found"))).toBe(false);
    expect(isWalletUserRejection(new Error("Unsupported account"))).toBe(false);
    expect(isWalletUserRejection({ code: -32000, message: "internal error" })).toBe(false);
  });
});
