import { Page } from "@playwright/test";

/**
 * A minimal but complete `WalletToken` (matching redux/features/walletSlice.ts) for a native-ETH
 * holding on Ethereum mainnet. A funded sell token is REQUIRED to reach the swap review step:
 * `useBalanceValidation` marks any sell asset the wallet doesn't hold as `balanceExceeded`, which
 * makes `ActionsSection` render an "Insufficient balance" button instead of the Swap button.
 *
 * The logo is the app's own local chain icon (a real, always-resolvable asset) so the funded holding
 * never introduces a false "broken/fallback image" in the icon-integrity test.
 */
export const FUNDED_ETH_TOKEN = {
  tokenAddress: null,
  name: "Ethereum",
  symbol: "ETH",
  logo: "/icons/chains/ether.svg",
  thumbnail: "/icons/chains/ether.svg",
  decimals: 18,
  balance: "100000000000000000000",
  balanceFormatted: "100",
  possibleSpam: false,
  verifiedContract: true,
  nativeToken: true,
  catalogTrust: "trusted" as const,
  usdPrice: 3000,
  usdPrice24hrPercentChange: 0,
  usdPrice24hrUsdChange: 0,
  usdValue: "300000",
  usdValue24hrUsdChange: 0,
  portfolioPercentage: 100,
  totalSupply: null,
  totalSupplyFormatted: null,
  percentageRelativeToTotalSupply: null,
  chainHexId: "0x1",
  chainLocalId: "ethereum",
  isTrusted: true,
};

/**
 * Intercepts the wallet-assets backend call (`/wallet/assets/:address`) and returns a deterministic,
 * funded portfolio — no real balances, no network dependency. Without this the mock address holds
 * nothing, so a swap can never leave the "Insufficient balance" state.
 *
 * Must be called before the wallet connects (the app fetches assets right after `walletAddress` is set).
 */
export async function mockWalletAssets(
  page: Page,
  tokens: Array<Record<string, unknown>> = [FUNDED_ETH_TOKEN]
): Promise<void> {
  const totalUsdAmount = tokens.reduce((sum, tkn) => sum + Number(tkn.usdValue ?? 0), 0);

  await page.route("**/wallet/assets/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ totalUsdAmount: String(totalUsdAmount), walletTokens: tokens }),
    });
  });
}
