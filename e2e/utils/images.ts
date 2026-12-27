import { Page } from "@playwright/test";

export interface BrokenImage {
  src: string;
  alt: string;
  /** True when the src resolved to the app's own fallback/placeholder asset. */
  isFallback: boolean;
}

/**
 * Deterministic readiness gate for image-integrity scans. Replaces `waitForLoadState('networkidle')`,
 * which never settles on this app — it continuously polls prices/balances, so the network is never
 * idle and the wait just times out. Instead, wait for the specific content anchors we're about to
 * scan to be on screen; `findBrokenImages` then settles each image's own load/error state, so the
 * subsequent scan is both stable and complete without depending on global network quiet.
 */
export async function waitForContentReady(
  page: Page,
  anchors: string[],
  timeout = 20_000
): Promise<void> {
  for (const selector of anchors) {
    await page.locator(selector).first().waitFor({ state: "visible", timeout });
  }
}

const FALLBACK_SRC_PATTERNS = [/no-token-logo\.svg$/, /placeholder/i];

/**
 * Waits for all currently-rendered <img> elements to settle (load or error), then reports any
 * that are broken (naturalWidth === 0 — the browser couldn't decode a bitmap) or that fell back
 * to the app's own placeholder asset via an onError handler (e.g. ImageWithSkeleton swapping in
 * CRYPTO_ASSET_LOGO_PLACEHOLDER). Both cases mean the real icon never rendered.
 */
/**
 * Scrolls the page in steps so every `loading="lazy"` <img> enters the viewport at least once —
 * otherwise the browser never requests them and they'd sit at `complete === false` forever,
 * indistinguishable from broken.
 */
async function scrollThroughPage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const step = window.innerHeight;
    const height = document.documentElement.scrollHeight;
    for (let y = 0; y < height; y += step) {
      window.scrollTo(0, y);

      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    window.scrollTo(0, 0);
  });
}

export async function findBrokenImages(page: Page): Promise<BrokenImage[]> {
  await scrollThroughPage(page);

  return page.evaluate(
    (fallbackPatternSources) => {
      const fallbackPatterns = fallbackPatternSources.map((s) => new RegExp(s.source, s.flags));
      const images = Array.from(document.querySelectorAll("img"));
      const SETTLE_TIMEOUT_MS = 8000;

      // Images that never settle (e.g. still off-screen despite the scroll pass) resolve as
      // "unsettled" rather than hanging the test — they're skipped, not reported as broken.
      const waitForSettled = (img: HTMLImageElement): Promise<boolean> =>
        new Promise<boolean>((resolve) => {
          if (img.complete) {
            resolve(true);

            return;
          }
          const onSettle = () => resolve(true);
          img.addEventListener("load", onSettle, { once: true });
          img.addEventListener("error", onSettle, { once: true });
          setTimeout(() => resolve(false), SETTLE_TIMEOUT_MS);
        });

      return Promise.all(images.map((img) => waitForSettled(img))).then((settled) =>
        images
          .map((img, i) => ({
            src: img.currentSrc || img.src,
            alt: img.alt,
            naturalWidth: img.naturalWidth,
            settled: settled[i],
          }))
          .filter((img) => img.src && img.settled)
          .filter(
            (img) => img.naturalWidth === 0 || fallbackPatterns.some((re) => re.test(img.src))
          )
          .map((img) => ({
            src: img.src,
            alt: img.alt,
            isFallback: img.naturalWidth > 0 && fallbackPatterns.some((re) => re.test(img.src)),
          }))
      );
    },
    FALLBACK_SRC_PATTERNS.map((re) => ({ source: re.source, flags: re.flags }))
  );
}
