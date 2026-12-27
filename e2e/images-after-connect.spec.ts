import { test, expect } from "@playwright/test";
import { installWallet, connectWallet, MOCKABLE_WALLETS } from "./utils/wallet";
import { mockWalletAssets } from "./utils/walletAssets";
import { findBrokenImages, waitForContentReady } from "./utils/images";
import { selectToken } from "./utils/swap";

const METAMASK = MOCKABLE_WALLETS.find((w) => w.title === "MetaMask")!;

/**
 * Flow (a): after connecting a wallet, no token/wallet icon that is SUPPOSED to have a logo should
 * render as a broken or fallback image. Targets a reported bug where such icons fall back to the
 * placeholder once connected.
 *
 * These scans deliberately do NOT sweep the whole token catalog: it legitimately contains thousands
 * of long-tail tokens with no logo at all (spam / brand-new), and their placeholder fallback is
 * correct behaviour, not a bug. We scan the surfaces where every icon is expected to resolve — the
 * connected swap UI, the selected known tokens, and the connected-wallet panel.
 */
test.describe("Icon integrity after connecting", () => {
  test("no broken/fallback images on the swap page after connect", async ({ page }) => {
    await installWallet(page, METAMASK);
    await page.goto("/swap");
    await connectWallet(page, METAMASK);

    // connectWallet already waited for the connected header avatar; also ensure the swap form
    // itself is rendered (deterministic anchors) before scanning — no reliance on network idle.
    await waitForContentReady(page, [
      '[data-tour="swap-from-token"]',
      '[data-tour="swap-to-token"]',
    ]);
    const broken = await findBrokenImages(page);

    expect(
      broken,
      `broken/fallback images after connect:\n${JSON.stringify(broken, null, 2)}`
    ).toEqual([]);
  });

  test("selected known token icons (ETH, USDC) render — not fallbacks", async ({ page }) => {
    await installWallet(page, METAMASK);
    await mockWalletAssets(page);
    await page.goto("/swap");
    await connectWallet(page, METAMASK);

    // Pick two well-known tokens; their catalog logos must resolve. Once the picker closes, the
    // only token <img>s on the page are these two selections, so a page scan targets them exactly.
    await selectToken(page, "from", "ethereum");
    await selectToken(page, "to", "usdc");

    const broken = await findBrokenImages(page);

    expect(
      broken,
      `known token/wallet icons fell back after connect:\n${JSON.stringify(broken, null, 2)}`
    ).toEqual([]);
  });

  test("no broken/fallback icons in the connected-wallet panel", async ({ page }) => {
    // A funded holding (valid local logo) so the panel actually renders an asset row + chain icons.
    await installWallet(page, METAMASK);
    await mockWalletAssets(page);
    await page.goto("/swap");
    await connectWallet(page, METAMASK);

    // Open the connected-wallet dropdown/sheet (the account + assets panel).
    await page.locator('img[alt="User wallet"]').first().click();
    await expect(page.getByText(/assets/i).first()).toBeVisible({ timeout: 10_000 });

    const broken = await findBrokenImages(page);

    expect(
      broken,
      `broken/fallback icons in connected-wallet panel:\n${JSON.stringify(broken, null, 2)}`
    ).toEqual([]);
  });
});
