import { describe, expect, it } from "vitest";

import { formatNumber, isValidNumber } from "../number-format";

describe("isValidNumber", () => {
  it.each(["1", "0.000000000000000001", 5, 0.1 + 0.2])("accepts %s", (value) => {
    expect(isValidNumber(value)).toBe(true);
  });

  it.each(["", ".", "0", "0.", "-1", "abc", null, undefined, NaN, Infinity])(
    "rejects %s",
    (value) => {
      expect(isValidNumber(value)).toBe(false);
    }
  );
});

describe("formatNumber", () => {
  it.each([
    ["1234.5678", "1234.56"],
    [5, "5.00"],
    [0, "0.00"],
    ["12.50", "12.5"],
    ["0.001234", "0.001234"],
    ["0.0000000000012345678", "0.00000000000123456"],
    [1e-7, "0.0000001"],
    [0.1 + 0.2, "0.3"],
    ["123456789012345678901234567890", "123456789012345678901234567890.00"],
  ])("formats %s as %s", (value, formatted) => {
    expect(formatNumber(value)).toBe(formatted);
  });

  it.each(["abc", NaN, Infinity])("shows N/A for %s", (value) => {
    expect(formatNumber(value)).toBe("N/A");
  });
});
