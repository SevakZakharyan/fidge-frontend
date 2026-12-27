import { test, expect, Page } from "@playwright/test";

/**
 * Swap-status indicator (the persistent floating pill) — full lifecycle, desktop + mobile.
 *
 * The pill is driven entirely by the persisted `swapTracker` redux slice + the
 * `useSwapStatusTracking` poll hook (`GET /transaction/swap-status`). Neither needs a connected
 * wallet, so instead of driving a full (mocked) signing flow to submit a swap — the harness
 * deliberately stops before Confirm and never signs — we stage swaps two deterministic ways:
 *
 *   1. SEED the persisted slice into `localStorage['persist:root']` (a *guarded* init script that only
 *      writes on first load, so subsequent reloads exercise the app's OWN redux-persist rehydration —
 *      this is exactly the "survives refresh" mechanism). This is the same shape redux-persist writes.
 *   2. INTERCEPT `**\/transaction/swap-status**` so the test controls each swap's status transition and
 *      can inspect the outgoing request (id batching / never-empty).
 *
 * Timestamps that must be relative to "now" (e.g. the >18-min timeout case) are computed inside the
 * init script from `Date.now()` at load time, so the case is deterministic without a real wait.
 */

// ── i18n labels (messages/en.json → SwapStatusIndicator) ─────────────────────────
const CHIP = { pending: "Swapping", done: "Swap complete", failed: "Swap issue" };
const STATUS = {
  pending: "Pending",
  completed: "Completed",
  failed: "Failed",
  expired: "Expired",
  refunded: "Refunded",
  unknown: "Unconfirmed",
};

type SeedSwap = {
  swapIntentId: string;
  externalId?: string;
  /** Destination-chain settlement tx (cross-chain); drives the "View settlement" link. */
  fillTxHash?: string;
  kind?: "same-chain" | "cross-chain";
  fromChainId?: number;
  toChainId?: number;
  fromSymbol?: string;
  fromAmount?: string;
  toSymbol?: string;
  toAmount?: string;
  status?: string;
  /** How long ago the swap was submitted (ms). Drives the >18-min timeout case. */
  ageMs?: number;
};

/** Per-id status the mocked endpoint reports, plus a log of every request it received. */
type StatusController = { byId: Record<string, string>; requests: { ids: string[] }[] };

function fullSwap(s: SeedSwap) {
  return {
    swapIntentId: s.swapIntentId,
    externalId: s.externalId,
    fillTxHash: s.fillTxHash,
    kind: s.kind ?? "same-chain",
    fromChainId: s.fromChainId ?? 1,
    toChainId: s.toChainId ?? 1,
    fromSymbol: s.fromSymbol ?? "USDC",
    fromLogo: "/logo-white.svg",
    fromAmount: s.fromAmount ?? "100",
    toSymbol: s.toSymbol ?? "ETH",
    toLogo: "/logo-white.svg",
    toAmount: s.toAmount ?? "0.03",
    status: s.status ?? "pending",
  };
}

/**
 * Intercept the poll endpoint. Returns a controller whose `byId` map the test mutates to drive
 * transitions; ids not in the map are omitted from the response (backend "still reconciling"), so a
 * seeded `pending` swap stays pending until the test says otherwise.
 */
async function mockStatusEndpoint(page: Page): Promise<StatusController> {
  const controller: StatusController = { byId: {}, requests: [] };

  await page.route("**/transaction/swap-status**", async (route) => {
    const ids = (new URL(route.request().url()).searchParams.get("ids") ?? "")
      .split(",")
      .filter(Boolean);
    controller.requests.push({ ids });

    const statuses = ids
      .filter((id) => controller.byId[id])
      .map((id) => ({ swapIntentId: id, status: controller.byId[id] }));

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ statuses }),
    });
  });

  return controller;
}

/**
 * Guarded seed: writes the persisted slice ONLY if none exists yet, so the first load rehydrates our
 * fixture and every later reload rehydrates whatever the app itself persisted (the real survives-refresh
 * path). `submittedAt`/`updatedAt` are stamped from `Date.now()` in the browser so relative ages are exact.
 */
async function seedTracker(page: Page, swaps: SeedSwap[]): Promise<void> {
  const payload = swaps.map((s) => ({ swap: fullSwap(s), ageMs: s.ageMs ?? 1000 }));

  await page.addInitScript((entries) => {
    if (window.localStorage.getItem("persist:root")) return;
    // Suppress the first-visit product tour up front (its own storage key) so no
    // full-page `.guide-backdrop` ever mounts to intercept pill clicks. Dismissing it
    // interactively instead is both slow and, on a terminal (completed) swap, races the pill's
    // 30s auto-prune — seeding the "already seen" flag is deterministic and side-effect-free.
    window.localStorage.setItem("fidge_swap_tour_v1", "1");

    const now = Date.now();
    const map: Record<string, unknown> = {};
    for (const e of entries) {
      const submittedAt = now - (e.ageMs || 0);
      map[e.swap.swapIntentId] = { ...e.swap, submittedAt, updatedAt: submittedAt };
    }
    window.localStorage.setItem(
      "persist:root",
      JSON.stringify({
        swapTracker: JSON.stringify({ swaps: map }),
        _persist: JSON.stringify({ version: -1, rehydrated: false }),
      })
    );
  }, payload);
}

/** Common setup: mock endpoint, seed, load. Returns the status controller. */
async function stage(page: Page, swaps: SeedSwap[]): Promise<StatusController> {
  const controller = await mockStatusEndpoint(page);
  await seedTracker(page, swaps);
  // `domcontentloaded` (not the default `load`): the pill polls continuously, so waiting for the
  // network to settle needlessly stretches navigation on a busy dev server.
  await page.goto("/swap", { waitUntil: "domcontentloaded" });
  // Rehydration happens behind a PersistGate; give it room on a cold/busy dev server.
  await expect(chip(page)).toBeVisible({ timeout: 30_000 });

  return controller;
}

const chip = (page: Page) => page.locator(".ssi-chip");
const chipLabel = (page: Page) => page.locator(".ssi-chip__label");
const panel = (page: Page) => page.locator(".ssi-panel");
const rows = (page: Page) => page.locator(".ssi-row");

test.describe("Swap-status indicator — lifecycle", () => {
  // The app compiles routes on demand (Next dev) and rehydrates behind a PersistGate; give each
  // test headroom so a cold/busy dev server doesn't trip the default 30s cap.
  test.describe.configure({ timeout: 90_000 });

  test('a pending swap renders the animated "Swapping" pill', async ({ page }) => {
    await stage(page, [{ swapIntentId: "p1", status: "pending" }]);

    await expect(chip(page)).toBeVisible();
    await expect(chipLabel(page)).toHaveText(CHIP.pending);
    // Pending is animated: the spinner (not a static mark) is what renders.
    await expect(page.locator(".ssi-chip .ssi-icon--pending")).toBeVisible();
    await expect(page.locator(".ssi-chip .ssi-icon__mark")).toHaveCount(0);
  });

  test("pending → completed when the endpoint reports completed", async ({ page }) => {
    const ctl = await stage(page, [{ swapIntentId: "c1", status: "pending" }]);
    await expect(chip(page)).toBeVisible();

    ctl.byId["c1"] = "completed";

    await expect(chipLabel(page)).toHaveText(CHIP.done, { timeout: 15_000 });
    await chip(page).click();
    await expect(rows(page).first().locator(".ssi-row__statuslabel--success")).toHaveText(
      STATUS.completed
    );
  });

  for (const status of ["failed", "expired", "refunded"] as const) {
    test(`pending → ${status} renders the correct terminal state`, async ({ page }) => {
      const ctl = await stage(page, [{ swapIntentId: status, status: "pending" }]);
      await expect(chip(page)).toBeVisible();

      ctl.byId[status] = status;

      // All three are failure-style → chip shows the "issue" copy with error styling.
      await expect(chipLabel(page)).toHaveText(CHIP.failed, { timeout: 15_000 });
      await chip(page).click();
      await expect(rows(page).first().locator(".ssi-row__statuslabel--error")).toHaveText(
        STATUS[status]
      );
    });
  }

  test("SURVIVES REFRESH: a pending swap reappears and resumes polling after reload", async ({
    page,
  }) => {
    const ctl = await stage(page, [{ swapIntentId: "refresh-1", status: "pending" }]);
    await expect(chipLabel(page)).toHaveText(CHIP.pending);
    // Let the app persist its own rehydrated state before we reload.
    await expect.poll(() => ctl.requests.length).toBeGreaterThan(0);

    ctl.requests.length = 0;
    await page.reload();

    // The pill is back from the app's OWN persisted state...
    await expect(chipLabel(page)).toHaveText(CHIP.pending);
    // ...and polling resumed (a fresh swap-status request went out carrying the id).
    await expect.poll(() => ctl.requests.some((r) => r.ids.includes("refresh-1"))).toBe(true);
  });

  test("expand shows swap detail (pair, amounts, tx link); collapse hides it", async ({ page }) => {
    // `failed` (a terminal state that is never auto-pruned) keeps the row present for the whole
    // interaction; `completed` would self-clear 30s after settling.
    await stage(page, [
      {
        swapIntentId: "exp-1",
        status: "failed",
        externalId: "0xdeadbeef",
        fromSymbol: "USDC",
        fromAmount: "250",
        toSymbol: "ETH",
        toAmount: "0.081",
        fromChainId: 1,
        toChainId: 1,
      },
    ]);
    await expect(chip(page)).toBeVisible();

    await chip(page).click();
    await expect(panel(page)).toBeVisible();

    const row = rows(page).first();
    await expect(row).toContainText("250");
    await expect(row).toContainText("USDC");
    await expect(row).toContainText("0.081");
    await expect(row).toContainText("ETH");
    // Same-chain (chain 1) links the tx hash on Etherscan.
    await expect(row.locator(".ssi-row__link")).toHaveAttribute(
      "href",
      "https://etherscan.io/tx/0xdeadbeef"
    );

    await panel(page)
      .getByRole("button", { name: /collapse/i })
      .click();
    await expect(panel(page)).toBeHidden();
  });

  test("Solana same-chain row links its tx signature to Solscan", async ({ page }) => {
    // A Solana (Jupiter) swap tracks its tx signature as externalId; chain 501 → Solscan.
    await stage(page, [
      {
        swapIntentId: "sol-1",
        status: "failed",
        externalId: "5xSoLSignature",
        fromChainId: 501,
        toChainId: 501,
        fromSymbol: "SOL",
        toSymbol: "USDC",
      },
    ]);
    await chip(page).click();

    await expect(rows(page).first().locator(".ssi-row__link")).toHaveAttribute(
      "href",
      "https://solscan.io/tx/5xSoLSignature"
    );
  });

  test("cross-chain row links the settlement (fill) tx on the destination chain when present", async ({
    page,
  }) => {
    // Fusion+ order hash isn't explorable; the destination-chain fillTxHash is. Dest = Base (8453).
    await stage(page, [
      {
        swapIntentId: "xc-1",
        status: "pending",
        kind: "cross-chain",
        fromChainId: 1,
        toChainId: 8453,
        fillTxHash: "0xfill",
        externalId: "0xorderhash",
      },
    ]);
    await chip(page).click();

    const link = rows(page).first().locator(".ssi-row__link");
    await expect(link).toHaveAttribute("href", "https://basescan.org/tx/0xfill");
    await expect(link).toHaveText("View settlement");
  });

  test("cross-chain row shows NO link when there is no settlement tx yet (only an order hash)", async ({
    page,
  }) => {
    // Pending gasless cross-chain: only a non-explorable order hash, no fillTxHash → no broken link.
    await stage(page, [
      {
        swapIntentId: "xc-2",
        status: "pending",
        kind: "cross-chain",
        fromChainId: 1,
        toChainId: 8453,
        externalId: "0xorderhash",
      },
    ]);
    await chip(page).click();

    await expect(rows(page).first()).toBeVisible();
    await expect(rows(page).first().locator(".ssi-row__link")).toHaveCount(0);
  });

  test("shows the animated Fidge mark while pending", async ({ page }) => {
    await stage(page, [{ swapIntentId: "logo-1", status: "pending" }]);

    await expect(chip(page)).toBeVisible();
    await expect(page.locator(".ssi-chip .ssi-icon--pending .ssi-logoloader svg")).toBeVisible();
  });

  test("dismiss a terminal swap removes it (last one hides the pill)", async ({ page }) => {
    await stage(page, [{ swapIntentId: "done-1", status: "failed" }]);
    await expect(chip(page)).toBeVisible();

    await chip(page).click();
    await expect(rows(page)).toHaveCount(1);
    await rows(page).first().locator(".ssi-row__dismiss").click();

    // Was the only swap → the whole pill unmounts.
    await expect(chip(page)).toHaveCount(0);
  });

  test("multiple concurrent swaps stack with a count badge and resolve independently", async ({
    page,
  }) => {
    const ctl = await stage(page, [
      { swapIntentId: "m-a", status: "pending", fromSymbol: "USDC", toSymbol: "ETH" },
      { swapIntentId: "m-b", status: "pending", fromSymbol: "DAI", toSymbol: "WBTC" },
    ]);

    await expect(chip(page)).toBeVisible();
    // Count badge reflects the total tracked (>1).
    await expect(page.locator(".ssi-chip__count")).toHaveText("2");

    // Resolve them to DIFFERENT terminal states in one poll cycle.
    ctl.byId["m-a"] = "completed";
    ctl.byId["m-b"] = "failed";

    await chip(page).click();
    await expect(panel(page).locator(".ssi-row__statuslabel--success")).toHaveText(
      STATUS.completed,
      { timeout: 15_000 }
    );
    await expect(panel(page).locator(".ssi-row__statuslabel--error")).toHaveText(STATUS.failed, {
      timeout: 15_000,
    });
    await expect(rows(page)).toHaveCount(2);
  });

  test('TIMEOUT → unknown: a >18-min-old pending swap renders "Unconfirmed" on load', async ({
    page,
  }) => {
    // Seeded 19 min old; the endpoint omits it (still "pending" upstream), so only the client-side
    // max-track guard can resolve it — to the client-only `unknown` terminal state.
    await stage(page, [{ swapIntentId: "stale-1", status: "pending", ageMs: 19 * 60_000 }]);

    await expect(chip(page)).toBeVisible();
    await expect(chipLabel(page)).toHaveText(CHIP.failed, { timeout: 15_000 });
    await chip(page).click();
    await expect(rows(page).first().locator(".ssi-row__statuslabel--error")).toHaveText(
      STATUS.unknown,
      { timeout: 15_000 }
    );
  });

  test("poll requests never carry an empty ids list and are chunked at 25", async ({ page }) => {
    // 26 pending → the single poll must split into 25 + 1 (backend 400s above 25) and never send [].
    const swaps: SeedSwap[] = Array.from({ length: 26 }, (_, i) => ({
      swapIntentId: `chunk-${i}`,
      status: "pending",
    }));
    const ctl = await stage(page, swaps);

    await expect(chip(page)).toBeVisible();
    // Wait until the first poll cycle's two chunk-requests have landed.
    await expect.poll(() => ctl.requests.length, { timeout: 15_000 }).toBeGreaterThanOrEqual(2);

    // No request is ever empty, and none exceeds the 25-id cap.
    expect(ctl.requests.every((r) => r.ids.length > 0)).toBe(true);
    expect(Math.max(...ctl.requests.map((r) => r.ids.length))).toBeLessThanOrEqual(25);
    // At least one full chunk of 25 was sent, and one poll cycle covered all 26 unique ids.
    expect(ctl.requests.some((r) => r.ids.length === 25)).toBe(true);
    const firstCycle = ctl.requests.slice(0, 2).flatMap((r) => r.ids);
    expect(new Set(firstCycle).size).toBe(26);
  });
});
