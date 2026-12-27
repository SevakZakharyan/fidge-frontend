import { test, expect } from "@playwright/test";
import { installWallet, connectWallet, MOCKABLE_WALLETS } from "./utils/wallet";
import { mockWalletAssets } from "./utils/walletAssets";
import { mockAssetCatalog, catalogAsset, mockSwapQuote, fillSwapAndOpenReview } from "./utils/swap";
import { dismissOnboardingOverlays } from "./utils/onboarding";

const METAMASK = MOCKABLE_WALLETS.find((w) => w.title === "MetaMask")!;
const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

/**
 * DOM-assertion coverage for the two layout fixes that jsdom can't verify (no layout engine):
 *   - the transaction-confirmation modal centers its content,
 *   - the header chain badge / network selector does not overflow the viewport.
 * Real browser (Playwright) so bounding boxes are meaningful.
 */
test.describe("Visual / layout", () => {
  test("the confirmation modal centers its content (tx-confirmation centering)", async ({
    page,
  }) => {
    await installWallet(page, METAMASK);
    await mockWalletAssets(page);
    await mockAssetCatalog(page, {
      favorites: [
        catalogAsset({
          id: "usdc",
          assetLocalId: "usdc",
          name: "USD Coin",
          symbol: "USDC",
          contractAddress: USDC,
          decimals: 6,
        }),
      ],
      search: [
        catalogAsset({
          id: "eth",
          assetLocalId: "ethereum",
          name: "Ethereum",
          symbol: "ETH",
          contractAddress: "native",
        }),
        catalogAsset({
          id: "usdc",
          assetLocalId: "usdc",
          name: "USD Coin",
          symbol: "USDC",
          contractAddress: USDC,
          decimals: 6,
        }),
      ],
    });
    await mockSwapQuote(page);

    await page.goto("/swap");
    await dismissOnboardingOverlays(page);
    await connectWallet(page, METAMASK);

    const confirm = await fillSwapAndOpenReview(page, {
      fromQuery: "ethereum",
      toQuery: "usdc",
      amount: "0.05",
    });
    // Clicking confirm dispatches setLoading() → the confirmation-states modal appears immediately
    // (the mock wallet rejects the actual signing, which is fine: we only assert the layout here).
    await confirm.click();

    const modal = page.locator(".db-modal").last();
    await expect(modal).toBeVisible({ timeout: 10_000 });

    const statusText = modal
      .getByText(/Confirm in you wallet|Processing Transaction|Transaction (Submitted|Failed)/i)
      .first();
    await expect(statusText).toBeVisible();

    const modalBox = await modal.boundingBox();
    const textBox = await statusText.boundingBox();
    expect(modalBox).not.toBeNull();
    expect(textBox).not.toBeNull();
    const modalCenter = modalBox!.x + modalBox!.width / 2;
    const textCenter = textBox!.x + textBox!.width / 2;
    // The status text is centered within the modal (within a small tolerance).
    expect(Math.abs(modalCenter - textCenter)).toBeLessThan(12);
  });

  test("the header network selector / chain badge does not overflow the viewport", async ({
    page,
  }) => {
    await installWallet(page, METAMASK);
    await mockWalletAssets(page);
    await page.goto("/swap");
    await dismissOnboardingOverlays(page);

    // The network selector chip is present on the trade page.
    const chip = page.locator('[data-tour="swap-network"]').first();
    await expect(chip).toBeVisible();

    // It must sit fully within the viewport (no horizontal spill).
    const viewport = page.viewportSize()!;
    const chipBox = await chip.boundingBox();
    expect(chipBox).not.toBeNull();
    expect(chipBox!.x).toBeGreaterThanOrEqual(0);
    expect(chipBox!.x + chipBox!.width).toBeLessThanOrEqual(viewport.width + 1);

    // Connect a wallet → the wallet chain badge renders in the header; the page must still not
    // gain a horizontal scrollbar (the overflow regression manifested as body-level overflow).
    await connectWallet(page, METAMASK);
    const bodyOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(bodyOverflow).toBeLessThanOrEqual(1);
  });
});
