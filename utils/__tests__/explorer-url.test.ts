import { describe, it, expect } from "vitest";

import { explorerTxUrl } from "../explorer-url";

/**
 * The swap-status pill's per-row "View tx" link. Same-chain rows link the tx hash on the source
 * chain; cross-chain rows link the settlement (fill) tx on the destination chain. Chains with no
 * explorer, and missing hashes, must yield null so the row simply omits the link.
 */
describe("explorerTxUrl", () => {
  it("builds a tx URL for every supported chain id", () => {
    expect(explorerTxUrl(1, "0xabc")).toBe("https://etherscan.io/tx/0xabc");
    expect(explorerTxUrl(10, "0xabc")).toBe("https://optimistic.etherscan.io/tx/0xabc");
    expect(explorerTxUrl(56, "0xabc")).toBe("https://bscscan.com/tx/0xabc");
    expect(explorerTxUrl(137, "0xabc")).toBe("https://polygonscan.com/tx/0xabc");
    expect(explorerTxUrl(8453, "0xabc")).toBe("https://basescan.org/tx/0xabc");
    expect(explorerTxUrl(42161, "0xabc")).toBe("https://arbiscan.io/tx/0xabc");
    expect(explorerTxUrl(43114, "0xabc")).toBe("https://snowtrace.io/tx/0xabc");
  });

  it("links a Solana (501) swap by its tx signature to Solscan", () => {
    // A Solana (Jupiter) swap tracks its tx signature as `externalId`; it resolves on Solscan.
    expect(explorerTxUrl(501, "5xSig")).toBe("https://solscan.io/tx/5xSig");
  });

  it("returns null for a chain with no known explorer (e.g. TON)", () => {
    expect(explorerTxUrl(9999, "0xabc")).toBeNull();
  });

  it("returns null when there is no hash to link (TON has no client-side hash)", () => {
    expect(explorerTxUrl(1, undefined)).toBeNull();
    expect(explorerTxUrl(1, null)).toBeNull();
    expect(explorerTxUrl(1, "")).toBeNull();
  });
});
