import { test, expect } from "@playwright/test";
import { selectToken, mockSwapQuote } from "./utils/swap";

/**
 * Landing quick-swap widget:
 *   1. On app entry (`/`) the widget renders a Uniswap-style quick-swap card.
 *   2. Selecting a pair + amount fetches and shows a LIVE quote — with NO wallet connected
 *      (the quote request must carry no `walletAddress`).
 *   3. Clicking "Swap" navigates to `/swap` pre-filled via a deeplink and fetches a FRESH quote
 *      there (the widget never executes — it only hands off the selection).
 *
 * Like the other swap specs this drives the real token catalog (`find-assets`), so it needs a
 * running backend. Only the quote endpoint is
 * mocked, so no pricing upstream is required and nothing is ever signed or broadcast.
 */
test.describe("Landing quick-swap widget", () => {
  test("quotes a pair pre-connect, then hands off to /swap pre-filled", async ({ page }) => {
    // Record every quote request so we can assert (a) it ran with no wallet and (b) /swap re-quotes.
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

    await mockSwapQuote(page);

    await page.goto("/");

    // (1) The widget is present on the landing page.
    const widget = page.locator('[data-tour="quick-swap-widget"]');
    await expect(widget).toBeVisible();

    // No wallet is connected in this test — pick a pair + amount purely to get a quote.
    await selectToken(page, "from", "ethereum");
    await selectToken(page, "to", "usdc");
    await page.locator("#amount-swapFrom").fill("0.05");

    // (2) The read-only receive amount is populated by the quote — proving quotes work pre-connect.
    await expect(page.locator("#amount-swapTo")).not.toHaveValue("", { timeout: 30_000 });

    // The pre-connect quote must NOT include a wallet address.
    expect(quoteRequests.length).toBeGreaterThan(0);
    expect(quoteRequests[0]).not.toHaveProperty("walletAddress");

    const quotesBeforeHandoff = quoteRequests.length;

    // (3) The "Swap" CTA becomes enabled and hands off to /swap with a pre-filled deeplink.
    const cta = widget.locator(".qsw-cta");
    await expect(cta).not.toHaveClass(/sw-disabled-btn/, { timeout: 15_000 });
    await cta.click();

    // URL carries the pair + amount deeplink.
    await expect(page).toHaveURL(/\/swap\?.*\bfrom=/, { timeout: 10_000 });
    await expect(page).toHaveURL(/[?&]amount=0\.05\b/);
    await expect(page).toHaveURL(/[?&]to=/);

    // The swap page is pre-filled: the sell amount survives the handoff...
    await expect(page.locator("#amount-swapFrom")).toHaveValue("0.05", { timeout: 15_000 });
    // ...and it fetches a FRESH quote (repopulating the read-only receive amount).
    await expect(page.locator("#amount-swapTo")).not.toHaveValue("", { timeout: 30_000 });
    await expect
      .poll(() => quoteRequests.length, { timeout: 30_000 })
      .toBeGreaterThan(quotesBeforeHandoff);
  });
});
