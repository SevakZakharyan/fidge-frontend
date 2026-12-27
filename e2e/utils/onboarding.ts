import { Page } from "@playwright/test";

/** Dismisses the first-visit product tour, whose full-page backdrop blocks every other click on a fresh session. */
export async function dismissOnboardingOverlays(page: Page): Promise<void> {
  // Not necessarily a semantic <button> (product-tour libraries often render plain clickable
  // spans/links), so match by text rather than role.
  const skipTour = page.getByText("Skip tour", { exact: true });
  await skipTour
    .waitFor({ state: "visible", timeout: 4000 })
    .then(() => skipTour.click())
    .catch(() => {});
}
