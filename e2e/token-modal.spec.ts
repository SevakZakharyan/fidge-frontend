import { test, expect } from "@playwright/test";
import { installWallet, connectWallet, MOCKABLE_WALLETS } from "./utils/wallet";
import { mockWalletAssets, FUNDED_ETH_TOKEN } from "./utils/walletAssets";
import { mockAssetCatalog, catalogAsset, selectToken } from "./utils/swap";
import { dismissOnboardingOverlays } from "./utils/onboarding";

const METAMASK = MOCKABLE_WALLETS.find((w) => w.title === "MetaMask")!;
const USDC_ETH = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const USDC_SOL = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/**
 * Token-modal integration journeys, hermetic (catalog + wallet + quote all mocked):
 *   - EVM ↔ Solana cross-chain pairs are blocked at pick time (greyed, non-selectable),
 *   - the user's held tokens float to the top of the list.
 *
 * The ranking/disable LOGIC is unit-tested (modal-wallet-asset-list, AssetsList); these assert the
 * same behaviour through the real modal + redux + virtualised list.
 */
test.describe("Token modal", () => {
  test("greys out and blocks a Solana token once an EVM token is chosen (EVM↔Solana block)", async ({
    page,
  }) => {
    await mockAssetCatalog(page, {
      favorites: [],
      search: [
        catalogAsset({
          id: "usdc-eth",
          assetLocalId: "usdc-eth",
          name: "USD Coin",
          symbol: "USDC",
          platform: "ethereum",
          contractAddress: USDC_ETH,
        }),
        catalogAsset({
          id: "usdc-sol",
          assetLocalId: "usdc-sol",
          name: "USD Coin (Solana)",
          symbol: "USDCSOL",
          platform: "solana",
          contractAddress: USDC_SOL,
          decimals: 6,
        }),
      ],
    });

    await page.goto("/swap");
    await dismissOnboardingOverlays(page);

    // Pick the EVM USDC on the sell side (no wallet needed to browse the catalog).
    await selectToken(page, "from", "usdc");

    // Open the buy-side modal; the Solana USDC must now be disabled (EVM↔Solana pair blocked).
    await page
      .locator('[data-tour="swap-to-token"] .select-token-btn, [data-tour="swap-to-token"]')
      .first()
      .click();
    await page.locator("#token-search").fill("usdc");

    const solRow = page
      .locator(".cm-assets-ul li.cm-asset-li", { hasText: "USD Coin (Solana)" })
      .first();
    await expect(solRow).toBeVisible();
    await expect(solRow).toHaveAttribute("aria-disabled", "true");

    // Even a FORCED click (bypassing Playwright's own disabled-actionability check) must NOT
    // select it — the row's onClick early-returns for a disabled combo, so the buy side stays empty.
    await solRow.click({ force: true });
    await expect(page.locator('[data-tour="swap-to-token"]')).toContainText(/select token/i);
  });

  test("floats the user's held token to the top of the list", async ({ page }) => {
    // Wallet holds native ETH (funded) + a DAI position; DAI must outrank an unheld blue-chip the
    // backend returns first.
    const heldDai = {
      ...FUNDED_ETH_TOKEN,
      tokenAddress: "0x6b175474e89094c44da98b954eedeac495271d0f",
      name: "Dai Stablecoin",
      symbol: "DAI",
      nativeToken: false,
      usdValue: "500",
      balanceFormatted: "500",
    };
    await mockWalletAssets(page, [FUNDED_ETH_TOKEN, heldDai]);
    await mockAssetCatalog(page, {
      favorites: [],
      search: [
        // Backend returns a high-`order` unheld token FIRST...
        catalogAsset({
          id: "wbtc",
          assetLocalId: "wbtc",
          name: "Wrapped BTC",
          symbol: "WBTC",
          contractAddress: "0x2260fac5e5542a773aa44fbcfedf7c193bc2c599",
          order: 100,
        }),
        // ...and the held DAI second.
        catalogAsset({
          id: "dai",
          assetLocalId: "dai",
          name: "Dai Stablecoin",
          symbol: "DAI",
          contractAddress: "0x6b175474e89094c44da98b954eedeac495271d0f",
          order: 10,
        }),
      ],
    });

    await installWallet(page, METAMASK);
    await page.goto("/swap");
    await dismissOnboardingOverlays(page);
    await connectWallet(page, METAMASK);

    await page
      .locator('[data-tour="swap-from-token"] .select-token-btn, [data-tour="swap-from-token"]')
      .first()
      .click();
    await page.locator("#token-search").fill("coin");

    const rows = page.locator(".cm-assets-ul li.cm-asset-li:not(.animate-pulse)");
    await expect(rows.first()).toContainText("DAI"); // held token leads, above the unheld WBTC
  });
});
