import BigNumber from "bignumber.js";

/**
 * Compute the displayed amount for a balance fast-select (25% / 50% / max).
 *
 * Returns `null` when the balance is non-positive, the fraction is out of
 * range, or the result rounds down to 0 at the token's decimals.
 */
export function amountFromBalanceFraction(
  balanceFormatted: string,
  fraction: number | "max",
  decimals = 18
): string | null {
  let bal: BigNumber;
  try {
    bal = new BigNumber(String(balanceFormatted ?? 0));
  } catch {
    return null;
  }

  if (!bal.isFinite() || bal.lte(0)) return null;

  let raw: BigNumber;

  if (fraction === "max") {
    raw = bal;
  } else {
    if (!Number.isFinite(fraction) || fraction <= 0 || fraction > 1) {
      return null;
    }

    raw = bal.times(String(fraction));
  }

  const dec = Math.max(0, Math.min(decimals, 18));
  let amountStr = raw.round(dec, BigNumber.ROUND_DOWN).toFixed(dec);

  if (amountStr.includes(".")) {
    amountStr = amountStr.replace(/0+$/, "").replace(/\.$/, "");
  }

  if (amountStr === "" || amountStr === "0") return null;

  return amountStr;
}
