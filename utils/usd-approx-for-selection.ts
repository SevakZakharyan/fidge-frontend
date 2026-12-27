import BigNumber from "bignumber.js";

import type { Chain } from "@/shared";
import type { WalletToken } from "@/redux/features/walletSlice";
import { findWalletTokenForTradeSelection } from "@/utils/wallet-token-for-trade";
import { isValidNumber } from "@/utils/number-format";

type Selection = {
  contractAddress: string | null;
  chainId: number | null;
  amount: string;
};

/**
 * The approximate USD value of a selected token, based on the price in the connected wallet.
 * Returns `null` when the wallet does not hold the token or has no price for it.
 */
export function usdApproxForSelection(
  walletAssets: WalletToken[] | undefined,
  chains: Record<string, Chain>,
  selection: Selection
): BigNumber | null {
  if (!selection.amount || !isValidNumber(selection.amount)) {
    return null;
  }

  const token = findWalletTokenForTradeSelection(
    walletAssets,
    chains,
    selection.contractAddress,
    selection.chainId
  );

  if (!token) {
    return null;
  }

  const amt = new BigNumber(selection.amount);

  if (!amt.isFinite() || amt.lte(0)) {
    return null;
  }

  const price = token.usdPrice;

  // Pass prices as strings — bignumber.js rejects Number values with >15 significant digits.
  if (typeof price === "number" && price > 0) {
    return amt.times(String(price));
  }

  const bal = new BigNumber(String(token.balanceFormatted || 0));
  const holdingUsd = new BigNumber(String(token.usdValue || 0));

  if (bal.gt(0) && holdingUsd.gt(0)) {
    return amt.div(bal).times(holdingUsd);
  }

  return null;
}
