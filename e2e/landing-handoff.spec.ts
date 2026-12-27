import { test, expect } from "@playwright/test";
import { mockAssetCatalog, catalogAsset, mockSwapQuote } from "./utils/swap";
import { dismissOnboardingOverlays } from "./utils/onboarding";

/**
 * Hermetic landing → /swap deeplink handoff (catalog + quote mocked, NO live backend, NO wallet).
 * Complements landing-quick-swap.spec (which drives the live catalog) by making the whole journey
 * backend-independent and covering the mobile layout too.
 *
 * Journey: on `/`, the quick-swap widget quotes a pair PRE-CONNECT, then "Swap" hands the pair +
 * amount to `/swap` via a deeplink, where a fresh quote fires.
 */
const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

async function stubCatalog(page: import("@playwright/test").Page) {
  await mockAssetCatalog(page, {
    favorites: [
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
}

/** Select a token inside the LANDING widget (same data-tour hooks as the swap page). */
async function pickInWidget(
  page: import("@playwright/test").Page,
  side: "from" | "to",
  query: string
) {
  const tour = side === "from" ? "swap-from-token" : "swap-to-token";
  await page
    .locator(`[data-tour="${tour}"] .select-token-btn, [data-tour="${tour}"]`)
    .first()
    .click();
  const search = page.locator("#token-search");
  await search.waitFor({ state: "visible", timeout: 10_000 });
  await search.fill(query);
  const row = page
    .locator(".cm-assets-ul li.cm-asset-li:not(.animate-pulse)")
    .filter({ hasText: new RegExp(query, "i") })
    .first();
  await row.waitFor({ state: "visible", timeout: 15_000 });
  await row.click();
  await expect(search).toBeHidden({ timeout: 10_000 });
}

// Runs on BOTH the desktop and mobile projects (see playwright.config.ts) — no manual filtering.
test.describe("Landing → /swap handoff", () => {
  test("quotes pre-connect on the landing widget, then hands off to a pre-filled /swap", async ({
    page,
  }) => {
    const quoteRequests: Array<Record<string, unknown>> = [];
    page.on("request", (req) => {
      if (req.url().includes("/transaction/quote-swap") && req.method() === "POST") {
        try {
          quoteRequests.push(JSON.parse(req.postData() ?? "{}"));
        } catch {
          quoteRequests.push({});
        }
      }
    });

    await stubCatalog(page);
    await page.goto("/");
    await dismissOnboardingOverlays(page);

    const widget = page.locator('[data-tour="quick-swap-widget"]');
    await expect(widget).toBeVisible();

    await pickInWidget(page, "from", "eth");
    await pickInWidget(page, "to", "usdc");
    await page.locator("#amount-swapFrom").fill("0.05");

    // (1) Quote fires with NO wallet → read-only receive amount fills, payload has no walletAddress.
    await expect(page.locator("#amount-swapTo")).not.toHaveValue("", { timeout: 30_000 });
    expect(quoteRequests.length).toBeGreaterThan(0);
    expect(quoteRequests[0]).not.toHaveProperty("walletAddress");
    const before = quoteRequests.length;

    // (2) Swap → deeplink to /swap, pre-filled, fresh quote.
    const cta = widget.locator(".qsw-cta");
    await expect(cta).not.toHaveClass(/sw-disabled-btn/, { timeout: 15_000 });
    await cta.click();

    await expect(page).toHaveURL(/\/swap\?.*\bamount=0\.05\b/, { timeout: 10_000 });
    await expect(page.locator("#amount-swapFrom")).toHaveValue("0.05", { timeout: 15_000 });
    await expect(page.locator("#amount-swapTo")).not.toHaveValue("", { timeout: 30_000 });
    await expect.poll(() => quoteRequests.length, { timeout: 30_000 }).toBeGreaterThan(before);
  });
});
