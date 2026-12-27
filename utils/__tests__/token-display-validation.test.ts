import { describe, it, expect } from "vitest";

import {
  hasValidTokenLabel,
  detectSuspiciousLabel,
  hasValidTokenDisplayMeta,
} from "@/utils/token-display-validation";

describe("hasValidTokenLabel", () => {
  it("is true for any label with a visible (non-whitespace) character", () => {
    expect(hasValidTokenLabel("USDC")).toBe(true);
    expect(hasValidTokenLabel("  X ")).toBe(true);
  });
  it("is false for empty / whitespace-only / nullish labels", () => {
    expect(hasValidTokenLabel("")).toBe(false);
    expect(hasValidTokenLabel("   ")).toBe(false);
    expect(hasValidTokenLabel(null)).toBe(false);
    expect(hasValidTokenLabel(undefined)).toBe(false);
  });
});

describe("detectSuspiciousLabel", () => {
  it("accepts a normal token (returns null)", () => {
    expect(detectSuspiciousLabel("USD Coin", "USDC")).toBeNull();
    expect(detectSuspiciousLabel("Wrapped Ether", "WETH")).toBeNull();
  });

  it.each([
    ["empty name", "", "USDC", "empty_label"],
    ["empty symbol", "USD Coin", "  ", "empty_label"],
    ["nullish", null, undefined, "empty_label"],
    ["no alphanumeric in symbol", "Token", "★★★", "no_alphanumeric"],
    ["no alphanumeric in name", "---", "TKN", "no_alphanumeric"],
    ["symbol too long", "Token", "ABCDEFGHIJKLMNOPQ", "symbol_too_long"], // 17 chars
    ["symbol has whitespace", "Token", "US DC", "symbol_has_whitespace"],
    ["symbol looks like a url (TLD)", "Claim now", "claim.io", "symbol_looks_like_url"],
    [
      "name contains a url scheme",
      "visit https://scam.example",
      "TKN",
      "label_contains_url_scheme",
    ],
    ["symbol contains www.", "Token", "www.x", "label_contains_url_scheme"],
  ])("flags %s as %s", (_label, name, symbol, reason) => {
    expect(detectSuspiciousLabel(name as string | null, symbol as string | null)).toBe(reason);
  });

  it("applies the checks in priority order (empty beats everything)", () => {
    // Empty symbol AND a url-ish name → empty_label wins (checked first).
    expect(detectSuspiciousLabel("http://x", "")).toBe("empty_label");
  });

  it("allows a 16-char symbol (the boundary) but rejects 17", () => {
    expect(detectSuspiciousLabel("Token", "ABCDEFGHIJKLMNOP")).toBeNull(); // 16
    expect(detectSuspiciousLabel("Token", "ABCDEFGHIJKLMNOPQ")).toBe("symbol_too_long"); // 17
  });
});

describe("hasValidTokenDisplayMeta", () => {
  it("is true only when detectSuspiciousLabel finds nothing", () => {
    expect(hasValidTokenDisplayMeta({ name: "USD Coin", symbol: "USDC" })).toBe(true);
    expect(hasValidTokenDisplayMeta({ name: "", symbol: "USDC" })).toBe(false);
    expect(hasValidTokenDisplayMeta({ name: "Airdrop", symbol: "claim.xyz" })).toBe(false);
  });
});
