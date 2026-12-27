import { describe, expect, it } from "vitest";

import { amountFromBalanceFraction } from "../amount-from-balance-fraction";

describe("amountFromBalanceFraction", () => {
  describe("fast-select fractions", () => {
    it("returns 25% of balance", () => {
      expect(amountFromBalanceFraction("100", 0.25, 18)).toBe("25");
    });

    it("returns 50% of balance", () => {
      expect(amountFromBalanceFraction("100", 0.5, 18)).toBe("50");
    });

    it("returns full balance on max", () => {
      expect(amountFromBalanceFraction("100", "max", 18)).toBe("100");
    });

    it("returns 10% of balance", () => {
      expect(amountFromBalanceFraction("100", 0.1, 18)).toBe("10");
    });

    it("returns 75% of balance", () => {
      expect(amountFromBalanceFraction("100", 0.75, 18)).toBe("75");
    });
  });

  describe("precision and rounding", () => {
    it("rounds down at token decimals (USDC, 6)", () => {
      expect(amountFromBalanceFraction("1.1234567", 0.25, 6)).toBe("0.280864");
    });

    it("strips trailing zeros after the decimal", () => {
      expect(amountFromBalanceFraction("1", 0.5, 18)).toBe("0.5");
    });

    it("drops a bare trailing dot", () => {
      expect(amountFromBalanceFraction("2.000000", "max", 6)).toBe("2");
    });

    it("caps decimals at 18 even when caller asks for more", () => {
      const out = amountFromBalanceFraction("1", "max", 100);
      expect(out).toBe("1");
    });

    it("handles very small balances without scientific notation", () => {
      const out = amountFromBalanceFraction("0.000000000000000010", "max", 18);
      expect(out).toBe("0.00000000000000001");
    });

    it("handles very large balances without precision loss", () => {
      const balance = "123456789012345.123456789012345678";
      const out = amountFromBalanceFraction(balance, "max", 18);
      expect(out).toBe(balance);
    });
  });

  describe("null / falsy inputs", () => {
    it("returns null for zero balance", () => {
      expect(amountFromBalanceFraction("0", 0.25, 18)).toBeNull();
      expect(amountFromBalanceFraction("0", "max", 18)).toBeNull();
    });

    it("returns null for empty / nullish balance", () => {
      expect(amountFromBalanceFraction("", 0.25)).toBeNull();
      expect(amountFromBalanceFraction(undefined as unknown as string, "max")).toBeNull();
    });

    it("returns null for non-numeric balance", () => {
      expect(amountFromBalanceFraction("abc", 0.25, 18)).toBeNull();
    });

    it("returns null for negative balance", () => {
      expect(amountFromBalanceFraction("-1", 0.25, 18)).toBeNull();
    });

    it("returns null when rounding produces zero", () => {
      expect(amountFromBalanceFraction("0.0000001", 0.25, 6)).toBeNull();
    });
  });

  describe("fraction validation", () => {
    it("returns null for non-finite fraction", () => {
      expect(amountFromBalanceFraction("1", NaN, 18)).toBeNull();
      expect(amountFromBalanceFraction("1", Infinity, 18)).toBeNull();
    });

    it("returns null for fraction <= 0", () => {
      expect(amountFromBalanceFraction("1", 0, 18)).toBeNull();
      expect(amountFromBalanceFraction("1", -0.5, 18)).toBeNull();
    });

    it("returns null for fraction > 1", () => {
      expect(amountFromBalanceFraction("1", 1.5, 18)).toBeNull();
      expect(amountFromBalanceFraction("1", 2, 18)).toBeNull();
    });

    it("accepts fraction === 1 as full balance", () => {
      expect(amountFromBalanceFraction("1", 1, 18)).toBe("1");
    });
  });
});
