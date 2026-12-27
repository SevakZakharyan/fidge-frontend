import path from "node:path";
import { defineConfig } from "vitest/config";

// Newer Node versions have a `localStorage` of their own, which hides the one from jsdom.
const DISABLE_NODE_STORAGE = "--no-experimental-webstorage";
const nodeFlags = process.allowedNodeEnvironmentFlags.has(DISABLE_NODE_STORAGE)
  ? [DISABLE_NODE_STORAGE]
  : [];

export default defineConfig({
  esbuild: {
    jsx: "automatic",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
    },
  },
  test: {
    // Tests that render components switch to jsdom with a `@vitest-environment jsdom` comment.
    environment: "node",
    include: ["**/__tests__/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
    pool: "forks",
    poolOptions: { forks: { execArgv: nodeFlags } },
  },
});
