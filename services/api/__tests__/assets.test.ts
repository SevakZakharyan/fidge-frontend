import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { findAssetByContract } from "@/services/api/assets";

const PLATFORM = "binance-smart-chain";
const WBNB = "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c";

function assetRow(contractAddress: string, symbol: string) {
  return {
    id: "x",
    assetLocalId: "x",
    name: symbol,
    logoSrc: `https://cdn/${symbol}.png`,
    symbol,
    platform: PLATFORM,
    contractAddress,
    decimals: 18,
  };
}

function mockFetchOnce(impl: { ok: boolean; json: () => unknown }) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: impl.ok,
    json: async () => impl.json(),
  });
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

describe("findAssetByContract", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.test";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("resolves the exact-address match (case-insensitive) and queries the right endpoint", async () => {
    const fetchMock = mockFetchOnce({
      ok: true,
      json: () => [assetRow(WBNB.toUpperCase(), "WBNB")],
    });

    const asset = await findAssetByContract(PLATFORM, WBNB);

    expect(asset).not.toBeNull();
    expect(asset?.symbol).toBe("WBNB");

    const calledUrl = fetchMock.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/assets/find-assets?");
    expect(calledUrl).toContain(`platform=${PLATFORM}`);
    expect(calledUrl).toContain(encodeURIComponent(WBNB).toLowerCase());
  });

  it("picks the matching row out of several returned assets", async () => {
    mockFetchOnce({
      ok: true,
      json: () => [
        assetRow("0x0000000000000000000000000000000000000001", "FOO"),
        assetRow(WBNB, "WBNB"),
      ],
    });

    const asset = await findAssetByContract(PLATFORM, WBNB);

    expect(asset?.contractAddress).toBe(WBNB);
  });

  it("returns null when the endpoint yields no matching contract", async () => {
    mockFetchOnce({
      ok: true,
      json: () => [assetRow("0x0000000000000000000000000000000000000001", "FOO")],
    });

    expect(await findAssetByContract(PLATFORM, WBNB)).toBeNull();
  });

  it("returns null on an empty result set", async () => {
    mockFetchOnce({ ok: true, json: () => [] });

    expect(await findAssetByContract(PLATFORM, WBNB)).toBeNull();
  });

  it("returns null on a non-OK response", async () => {
    mockFetchOnce({ ok: false, json: () => ({ error: "boom" }) });

    expect(await findAssetByContract(PLATFORM, WBNB)).toBeNull();
  });

  it("returns null when the payload is not an array", async () => {
    mockFetchOnce({ ok: true, json: () => ({ not: "an array" }) });

    expect(await findAssetByContract(PLATFORM, WBNB)).toBeNull();
  });

  it("returns null when fetch rejects", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("network down"));
    vi.stubGlobal("fetch", fetchMock);

    expect(await findAssetByContract(PLATFORM, WBNB)).toBeNull();
  });
});

/**
 * Regression: the wrapped-substitution must resolve on the SOURCE chain. `find-assets` can return
 * rows for more than one chain, so a contract-only match could surface the destination's token.
 * The resolver scopes to the requested platform so a wrong-chain row can never be returned.
 */
describe("findAssetByContract — resolution is scoped to the requested (source) platform", () => {
  const WETH_ETH = "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2";
  const WPOL_POLYGON = "0x0d500b1d8e8ef31e21c99d1db9a6444d3adf1270";

  function row(platform: string, contractAddress: string, symbol: string) {
    return {
      id: symbol,
      assetLocalId: symbol,
      name: symbol,
      logoSrc: `https://cdn/${symbol}.png`,
      symbol,
      platform,
      contractAddress,
      decimals: 18,
    };
  }

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.test";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns the SOURCE-chain row when the response mixes chains (ETH lookup → WETH, never WPOL)", async () => {
    // The gateway returns both the Ethereum WETH and a Polygon WPOL row.
    mockFetchOnce({
      ok: true,
      json: () => [row("polygon-pos", WPOL_POLYGON, "WPOL"), row("ethereum", WETH_ETH, "WETH")],
    });

    const asset = await findAssetByContract("ethereum", WETH_ETH);

    expect(asset?.symbol).toBe("WETH");
    expect(asset?.platform).toBe("ethereum");
  });

  it("rejects a same-contract row on the WRONG platform (never returns a destination-chain token)", async () => {
    // A row whose contract matches but sits on a different chain must NOT be resolved.
    mockFetchOnce({
      ok: true,
      json: () => [row("polygon-pos", WETH_ETH, "WETH.e")],
    });

    expect(await findAssetByContract("ethereum", WETH_ETH)).toBeNull();
  });

  it("matches platform case-insensitively", async () => {
    mockFetchOnce({
      ok: true,
      json: () => [row("Ethereum", WETH_ETH, "WETH")],
    });

    const asset = await findAssetByContract("ethereum", WETH_ETH);

    expect(asset?.symbol).toBe("WETH");
  });
});
