import { defineConfig, devices } from "@playwright/test";

/** Set `E2E_BASE_URL` to run against a deployed site instead of the local dev server. */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:4000";
const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(baseURL);

/**
 * The mobile project only uses a narrow screen. With a phone's user agent or touch input the app
 * would hand over to real wallet apps, which the simulated wallets cannot replace.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["html", { open: "never" }], ["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: false,
        hasTouch: false,
      },
    },
  ],
  // Only boot a dev server when targeting localhost; a deployed site has nothing to start.
  ...(isLocalhost
    ? {
        webServer: {
          command: "npm run dev",
          url: baseURL,
          reuseExistingServer: true,
          timeout: 120_000,
        },
      }
    : {}),
});
