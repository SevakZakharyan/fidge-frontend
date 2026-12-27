import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the network layer; we only assert the resolver's platform-mapping + fallback wiring.
const findAssetByContract = vi.fn();
vi.mock("@/services/api/assets", () => ({
  findAssetByContract: (platform: string, contract: string) =>
    findAssetByContract(platform, contract),
}));

import { resolveDeeplinkAsset } from "@/utils/resolve-deeplink-asset";

const asset = (over: Record<string, unknown> = {}) => ({
  id: "1",
  assetLocalId: "1",
  name: "USD Coin",
  logoSrc: "usdc.png",
  symbol: "USDC",
  platform: "ethereum",
  contractAddress: "0xusdc",
  decimals: 6,
  ...over,
});

describe("resolveDeeplinkAsset", () => {
  beforeEach(() => {
    findAssetByContract.mockReset();
  });

  it("maps a known chain id to its CoinGecko platform and forwards the contract", async () => {
    findAssetByContract.mockResolvedValue(asset());

    const result = await resolveDeeplinkAsset(1, "0xusdc");

    expect(findAssetByContract).toHaveBeenCalledWith("ethereum", "0xusdc");
    expect(result?.symbol).toBe("USDC");
  });

  it("resolves the Polygon platform for chain 137", async () => {
    findAssetByContract.mockResolvedValue(asset({ platform: "polygon-pos" }));

    await resolveDeeplinkAsset(137, "0xabc");

    expect(findAssetByContract).toHaveBeenCalledWith("polygon-pos", "0xabc");
  });

  it("short-circuits to null WITHOUT calling the API for an unknown chain id", async () => {
    const result = await resolveDeeplinkAsset(999999, "0xabc");

    expect(result).toBeNull();
    expect(findAssetByContract).not.toHaveBeenCalled();
  });

  it("passes through the API null result (unresolvable token) — caller still sets the raw pair", async () => {
    findAssetByContract.mockResolvedValue(null);

    const result = await resolveDeeplinkAsset(1, "native");

    expect(findAssetByContract).toHaveBeenCalledWith("ethereum", "native");
    expect(result).toBeNull();
  });

  it("forwards the native sentinel contract verbatim", async () => {
    findAssetByContract.mockResolvedValue(null);

    await resolveDeeplinkAsset(1, "native");

    expect(findAssetByContract).toHaveBeenCalledWith("ethereum", "native");
  });
});
