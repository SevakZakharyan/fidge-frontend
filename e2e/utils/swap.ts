import { Page, expect, Locator } from "@playwright/test";

export type SwapSide = "from" | "to";

/**
 * Intercepts the token catalog endpoints so a test drives the modal list deterministically, with NO
 * live backend: `/assets/favorites` (the initial per-chain list) and `/assets/find-assets` (search +
 * load-more). Pass the rows each should return. `find-assets` ignores the query and returns `search`
 * as-is, which is enough for ordering / disable-predicate assertions.
 */
export async function mockAssetCatalog(
  page: Page,
  {
    search = [],
    favorites = [],
  }: { search?: Array<Record<string, unknown>>; favorites?: Array<Record<string, unknown>> }
): Promise<void> {
  await page.route("**/assets/favorites**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(favorites),
    });
  });
  await page.route("**/assets/find-assets**", async (route) => {
    // Only the first page returns rows; a load-more (skip>0) returns [] so pagination terminates.
    const skip = new URL(route.request().url()).searchParams.get("skip");
    const body = skip ? [] : search;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
}

/** A catalog Asset row (matching types/asset.ts) for the mocked find-assets/favorites responses. */
export function catalogAsset(over: Record<string, unknown>): Record<string, unknown> {
  return {
    id: "id",
    assetLocalId: "id",
    name: "Token",
    logoSrc: "/logo-white.svg",
    symbol: "TKN",
    platform: "ethereum",
    contractAddress: "0x0000000000000000000000000000000000000001",
    decimals: 18,
    isTrusted: true,
    verifiedContract: true,
    ...over,
  };
}

/**
 * Intercepts the swap-quote backend call with a deterministic ETH→stablecoin quote (~$3000/ETH).
 * The quote provider is a live upstream that isn't reachable from a hermetic test run,
 * so mocking it keeps the swap-flow test focused on the
 * UI path to the confirm step rather than backend pricing. No signing/broadcast is involved either way.
 *
 * Must be called before the amount is entered (the quote fires as soon as a valid pair + amount exist).
 */
export async function mockSwapQuote(page: Page): Promise<void> {
  await page.route("**/transaction/quote-swap", async (route) => {
    const payload = JSON.parse(route.request().postData() ?? "{}");
    const srcAmount = Number(payload.swapFromAmount ?? 0);
    const destAmount = (srcAmount * 3000).toFixed(2);

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        quoteId: "e2e-mock-quote",
        destAmount,
        srcUsdAmount: destAmount,
        networkCostUsd: "0.50",
        gasCost: "0",
        gasCostInNativeToken: "0",
        fee: (Number(destAmount) * 0.001).toFixed(2),
        feePercent: 0.1,
        qSource: 0,
        maxSlippage: 0.5,
        minimumReceive: (Number(destAmount) * 0.99).toFixed(2),
        maxSlippagePercent: 0.5,
      }),
    });
  });
}

/**
 * Opens a side's token picker, searches for `query`, and selects the first result. Trusted catalog
 * tokens (ETH, USDC, …) select immediately; an untrusted token would raise a confirmation modal,
 * which these helpers deliberately do not auto-accept — pick trusted tokens.
 */
export async function selectToken(page: Page, side: SwapSide, query: string): Promise<void> {
  const tourAttr = side === "from" ? "swap-from-token" : "swap-to-token";
  await page
    .locator(`[data-tour="${tourAttr}"] .select-token-btn, [data-tour="${tourAttr}"]`)
    .first()
    .click();

  const search = page.locator("#token-search");
  await search.waitFor({ state: "visible", timeout: 10_000 });
  await search.fill(query);

  // Wait for the debounced search + fetch to actually surface a row MATCHING the query — clicking
  // the first non-skeleton row too early lands on a stale/pre-search item (e.g. a favorite), which
  // for the "to" side can duplicate the "from" token and get auto-cleared as an identical pair.
  const matchingRow = page
    .locator(".cm-assets-ul li.cm-asset-li:not(.animate-pulse)")
    .filter({ hasText: new RegExp(query, "i") })
    .first();
  await matchingRow.waitFor({ state: "visible", timeout: 15_000 });
  await matchingRow.click();

  // Modal closes on selection.
  await expect(search).toBeHidden({ timeout: 10_000 });
}

/** The main Swap button in the actions section (not the review-modal Confirm button). */
export function swapButton(page: Page): Locator {
  return page.locator(".sw-btn", { hasText: /^swap$/i }).first();
}

/**
 * Drives a same-chain swap from token entry all the way to the Review modal (the confirm step),
 * WITHOUT confirming. Returns once the review dialog with its Confirm button is visible.
 *
 * Assumes a wallet is connected and holds the `from` token (see mockWalletAssets).
 */
export async function fillSwapAndOpenReview(
  page: Page,
  {
    fromQuery = "ethereum",
    toQuery = "usdc",
    amount = "0.05",
  }: {
    fromQuery?: string;
    toQuery?: string;
    amount?: string;
  } = {}
): Promise<Locator> {
  await selectToken(page, "from", fromQuery);
  await selectToken(page, "to", toQuery);

  await page.locator("#amount-swapFrom").fill(amount);

  // The quote populates the read-only "to" amount; wait for it before opening review.
  await expect(page.locator("#amount-swapTo")).not.toHaveValue("", { timeout: 30_000 });

  // Swap becomes enabled once a quote is in and the wallet/amount checks pass.
  const swap = swapButton(page);
  await expect(swap).not.toHaveClass(/sw-disabled-btn/, { timeout: 15_000 });
  await swap.click();

  const confirm = page.getByRole("button", { name: /confirm swap/i });
  await expect(confirm).toBeVisible({ timeout: 10_000 });

  return confirm;
}

const MALICIOUS_WARNING_PATTERN =
  /malicious|this dapp may be|untrusted token selected|scam|phishing|suspicious dapp/i;

/** Asserts no "this dApp may be malicious"-style warning is shown anywhere on the page. */
export async function expectNoMaliciousWarning(page: Page): Promise<void> {
  await expect(page.getByText(MALICIOUS_WARNING_PATTERN)).toHaveCount(0);
}
