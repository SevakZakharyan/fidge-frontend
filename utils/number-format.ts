import BigNumber from "bignumber.js";

const NOT_AVAILABLE = "N/A";

/** Enough decimals to write out any token amount without exponential notation. */
const MAX_PLAIN_DECIMALS = 80;

/** Accepts any input, including partial ones such as ".", for which BigNumber itself throws. */
const parseBigNumber = (value: string | number): BigNumber | null => {
  try {
    // As a string, because BigNumber rejects JS numbers with more than 15 significant digits.
    const parsed = new BigNumber(String(value));

    return parsed.isFinite() ? parsed : null;
  } catch {
    return null;
  }
};

/** Strips trailing zeros after the decimal point (5.12000 → 5.12). */
const trimTrailingZeros = (value: string): string =>
  value.includes(".") ? value.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "") : value;

/** Keeps the leading zeros of a fraction plus the given number of digits after them. */
const takeSignificantDigits = (fraction: string, digitsCount: number): string => {
  const leadingZeros = fraction.length - fraction.replace(/^0+/, "").length;

  return fraction.slice(0, leadingZeros + digitsCount);
};

const significantDigitsFor = (fractionLength: number): number => {
  if (fractionLength <= 4) return 2;
  if (fractionLength <= 9) return 4;

  return 6;
};

/**
 * Formats an amount for display without exponential notation. Amounts of 1 and above show up to two
 * decimals. Smaller ones keep a few digits after the leading zeros, so tiny amounts stay readable.
 * Values are cut, never rounded up, so a balance is not shown as larger than it is.
 */
export const formatNumber = (value: string | number): string => {
  const parsed = parseBigNumber(value);
  if (!parsed) return NOT_AVAILABLE;

  const [integerPart, fraction] = trimTrailingZeros(parsed.toFixed(MAX_PLAIN_DECIMALS)).split(".");
  if (!fraction) return `${integerPart}.00`;

  const visibleFraction = parsed.lt(1)
    ? takeSignificantDigits(fraction, significantDigitsFor(fraction.length))
    : fraction.slice(0, 2);

  return `${integerPart}.${trimTrailingZeros(`.${visibleFraction}`).slice(1) || "00"}`;
};

/** True for a finite amount greater than zero. */
export const isValidNumber = (value: number | string | undefined | null): boolean => {
  if (value === null || value === undefined || value === "") return false;

  return parseBigNumber(value)?.gt(0) ?? false;
};
