import { test, expect } from "@playwright/test";
import { MOCKABLE_WALLETS, installWallet, connectWallet } from "./utils/wallet";
import { mockWalletAssets } from "./utils/walletAssets";

/**
 * Flow (b): connect each supported wallet we can mock end-to-end.
 *
 * One wallet is installed per test (a single injected `window.ethereum` mirrors a single real
 * extension). Each asserts the app reaches a connected state (the mock address is shown).
 */
test.describe("Wallet connection", () => {
  for (const wallet of MOCKABLE_WALLETS) {
    test(`connects ${wallet.title}`, async ({ page }) => {
      await installWallet(page, wallet);
      await mockWalletAssets(page);

      await page.goto("/swap");
      await connectWallet(page, wallet);

      // Sanity: the connect trigger is gone once connected.
      await expect(page.getByRole("button", { name: /connect a wallet/i })).toHaveCount(0);
    });
  }
});
