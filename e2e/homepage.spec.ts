import { test, expect } from "@playwright/test";
import { findBrokenImages, waitForContentReady } from "./utils/images";

test.describe("Homepage", () => {
  test("loads and renders every image without broken or fallback icons", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("body")).toBeVisible();

    // Wait for the price-changes carousel's token logos (the SSR'd remote icons most at risk of
    // falling back) to be on screen before scanning — a deterministic anchor, not network quiet.
    await waitForContentReady(page, ['.embla-prices .embla__slide img[alt="Asset Logo"]']);

    const broken = await findBrokenImages(page);

    expect(broken, `broken/fallback images found:\n${JSON.stringify(broken, null, 2)}`).toEqual([]);
  });
});
