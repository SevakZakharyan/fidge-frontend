import { test, expect } from "@playwright/test";
import { installWallet, connectWallet, MOCKABLE_WALLETS } from "./utils/wallet";
import { mockWalletAssets } from "./utils/walletAssets";
import { fillSwapAndOpenReview, expectNoMaliciousWarning, mockSwapQuote } from "./utils/swap";

const METAMASK = MOCKABLE_WALLETS.find((w) => w.title === "MetaMask")!;

/**
 * Flow (c) + (d): drive a real ETH → USDC swap through the UI up to — but NOT through — the confirm
 * step. Nothing is ever signed or broadcast: the mock provider rejects every signing method, and the
 * test stops at the Review dialog without clicking "Confirm Swap".
 */
test.describe("Swap flow (up to confirm)", () => {
  test("reaches the review/confirm step without a malicious-dApp warning", async ({ page }) => {
    await installWallet(page, METAMASK);
    await mockWalletAssets(page);
    await mockSwapQuote(page);

    await page.goto("/swap");
    await connectWallet(page, METAMASK);

    const confirmButton = await fillSwapAndOpenReview(page, {
      fromQuery: "ethereum",
      toQuery: "usdc",
      amount: "0.05",
    });

    // (c) The confirm step is reachable and shows no "malicious dApp"/untrusted warning.
    await expect(confirmButton).toBeVisible();
    await expectNoMaliciousWarning(page);

    // (d) The review modal shows swap values — the sell amount and both symbols.
    const modal = page
      .locator(".cm-modal")
      .filter({ hasText: /review/i })
      .first();
    await expect(modal.getByText("0.05", { exact: false })).toBeVisible();
    await expect(modal.getByText("ETH", { exact: true }).first()).toBeVisible();
    await expect(modal.getByText("USDC", { exact: true }).first()).toBeVisible();
  });

  test('funded balance is reflected (Swap button, not "Insufficient balance")', async ({
    page,
  }) => {
    await installWallet(page, METAMASK);
    await mockWalletAssets(page);

    await page.goto("/swap");
    await connectWallet(page, METAMASK);

    // With a funded ETH holding, selecting ETH as the sell token must not trip the balance guard.
    await page
      .locator('[data-tour="swap-from-token"] .select-token-btn, [data-tour="swap-from-token"]')
      .first()
      .click();
    await page.locator("#token-search").fill("ethereum");
    await page.locator("li.cm-asset-li:not(.animate-pulse)").first().click();
    await page.locator("#amount-swapFrom").fill("0.05");

    await expect(page.getByRole("button", { name: /insufficient/i })).toHaveCount(0);
  });
});
