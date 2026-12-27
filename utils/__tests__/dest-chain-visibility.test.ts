import { describe, it, expect } from "vitest";

import { ALL_NETWORKS_LOCAL_ID, SOLANA_CHAIN_ID, TON_CHAIN_ID } from "@/shared";
import {
  isEvmChainId,
  isDestChainDisabledForSource,
  initialPickerChainLocalId,
} from "@/utils/dest-chain-visibility";

const ETH = 1;
const POLYGON = 137;

describe("isEvmChainId", () => {
  it("is true for EVM chains, false for Solana/TON/null", () => {
    expect(isEvmChainId(ETH)).toBe(true);
    expect(isEvmChainId(POLYGON)).toBe(true);
    expect(isEvmChainId(SOLANA_CHAIN_ID)).toBe(false);
    expect(isEvmChainId(TON_CHAIN_ID)).toBe(false);
    expect(isEvmChainId(null)).toBe(false);
    expect(isEvmChainId(undefined)).toBe(false);
  });
});

describe("isDestChainDisabledForSource", () => {
  // Supported cross-chain matrix: EVM↔EVM only; Solana and TON are same-chain only.

  it("EVM source: DISABLES Solana and TON destinations, keeps EVM (same + EVM↔EVM cross-chain)", () => {
    expect(isDestChainDisabledForSource(ETH, SOLANA_CHAIN_ID)).toBe(true);
    expect(isDestChainDisabledForSource(ETH, TON_CHAIN_ID)).toBe(true);
    expect(isDestChainDisabledForSource(POLYGON, SOLANA_CHAIN_ID)).toBe(true);
    expect(isDestChainDisabledForSource(POLYGON, TON_CHAIN_ID)).toBe(true);
    // EVM↔EVM cross-chain and same-chain stay available.
    expect(isDestChainDisabledForSource(ETH, POLYGON)).toBe(false);
    expect(isDestChainDisabledForSource(ETH, ETH)).toBe(false);
  });

  it("Solana source: DISABLES every EVM chain AND TON (Solana is same-chain only)", () => {
    expect(isDestChainDisabledForSource(SOLANA_CHAIN_ID, ETH)).toBe(true);
    expect(isDestChainDisabledForSource(SOLANA_CHAIN_ID, POLYGON)).toBe(true);
    expect(isDestChainDisabledForSource(SOLANA_CHAIN_ID, TON_CHAIN_ID)).toBe(true);
    // SOL↔SOL stays available.
    expect(isDestChainDisabledForSource(SOLANA_CHAIN_ID, SOLANA_CHAIN_ID)).toBe(false);
  });

  it("TON source: DISABLES every EVM chain AND Solana (TON is same-chain only)", () => {
    expect(isDestChainDisabledForSource(TON_CHAIN_ID, ETH)).toBe(true);
    expect(isDestChainDisabledForSource(TON_CHAIN_ID, POLYGON)).toBe(true);
    expect(isDestChainDisabledForSource(TON_CHAIN_ID, SOLANA_CHAIN_ID)).toBe(true);
    // TON↔TON stays available.
    expect(isDestChainDisabledForSource(TON_CHAIN_ID, TON_CHAIN_ID)).toBe(false);
  });

  it("never disables a same-chain destination", () => {
    expect(isDestChainDisabledForSource(SOLANA_CHAIN_ID, SOLANA_CHAIN_ID)).toBe(false);
    expect(isDestChainDisabledForSource(TON_CHAIN_ID, TON_CHAIN_ID)).toBe(false);
    expect(isDestChainDisabledForSource(ETH, ETH)).toBe(false);
  });

  it("returns false when either chain id is missing", () => {
    expect(isDestChainDisabledForSource(null, SOLANA_CHAIN_ID)).toBe(false);
    expect(isDestChainDisabledForSource(ETH, null)).toBe(false);
    expect(isDestChainDisabledForSource(undefined, undefined)).toBe(false);
  });
});

describe("initialPickerChainLocalId — per-side default filter (decoupled pickers)", () => {
  // Maps the numeric source chain id → its chainLocalId, as the chains registry would.
  const resolve = (chainId: number): string | undefined =>
    (
      ({
        [SOLANA_CHAIN_ID]: "solana",
        [TON_CHAIN_ID]: "the-open-network",
        [ETH]: "ethereum",
        [POLYGON]: "polygon-pos",
      }) as Record<number, string>
    )[chainId];

  it("SOURCE picker (swapFrom) always defaults to All Networks, whatever the chain", () => {
    expect(initialPickerChainLocalId("swapFrom", ETH, resolve)).toBe(ALL_NETWORKS_LOCAL_ID);
    expect(initialPickerChainLocalId("swapFrom", SOLANA_CHAIN_ID, resolve)).toBe(
      ALL_NETWORKS_LOCAL_ID
    );
    expect(initialPickerChainLocalId("swapFrom", TON_CHAIN_ID, resolve)).toBe(
      ALL_NETWORKS_LOCAL_ID
    );
    expect(initialPickerChainLocalId("swapFrom", null, resolve)).toBe(ALL_NETWORKS_LOCAL_ID);
  });

  it("DESTINATION picker defaults to the SOURCE chain when the source is non-EVM (same-chain only)", () => {
    expect(initialPickerChainLocalId("swapTo", SOLANA_CHAIN_ID, resolve)).toBe("solana");
    expect(initialPickerChainLocalId("swapTo", TON_CHAIN_ID, resolve)).toBe("the-open-network");
  });

  it("DESTINATION picker defaults to All Networks for an EVM source (EVM↔EVM cross-chain stays open)", () => {
    expect(initialPickerChainLocalId("swapTo", ETH, resolve)).toBe(ALL_NETWORKS_LOCAL_ID);
    expect(initialPickerChainLocalId("swapTo", POLYGON, resolve)).toBe(ALL_NETWORKS_LOCAL_ID);
  });

  it("DESTINATION picker defaults to All Networks when the source chain is unset or unresolvable", () => {
    expect(initialPickerChainLocalId("swapTo", null, resolve)).toBe(ALL_NETWORKS_LOCAL_ID);
    expect(initialPickerChainLocalId("swapTo", undefined, resolve)).toBe(ALL_NETWORKS_LOCAL_ID);
    // non-EVM source but the registry can't resolve it → safe fallback, never a broken filter
    expect(initialPickerChainLocalId("swapTo", SOLANA_CHAIN_ID, () => undefined)).toBe(
      ALL_NETWORKS_LOCAL_ID
    );
  });
});
