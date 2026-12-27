// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEMO_ADDRESSES } from "@/demo/accounts";
import { handleDemoRequest, installDemoApi } from "@/demo/api";
import type { WalletToken } from "@/redux/features/walletSlice";
import type Asset from "@/types/asset";
import { resolveAssetTrust } from "@/utils/asset-trust";

const requestBody = <T>(path: string): T => handleDemoRequest(path).body as T;

describe("handleDemoRequest", () => {
  it("lists curated tokens for one network, or for all of them", () => {
    const polygon = requestBody<Asset[]>("/assets/favorites?networkLocalId=polygon-pos");
    const allNetworks = requestBody<Asset[]>("/assets/favorites?networkLocalId=all-networks");

    expect(new Set(polygon.map((asset) => asset.platform))).toEqual(new Set(["polygon-pos"]));
    expect(allNetworks.length).toBeGreaterThan(polygon.length);
    expect(allNetworks.every(resolveAssetTrust)).toBe(true);
  });

  it("ranks tokens with the highest order first, as the original catalog did", () => {
    const orders = requestBody<Asset[]>("/assets/favorites?networkLocalId=all-networks").map(
      (asset) => Number(asset.order)
    );

    expect(orders).toEqual([...orders].sort((first, second) => second - first));
  });

  it("finds tokens by symbol or contract, and marks the uncurated one as untrusted", () => {
    const [pepe] = requestBody<Asset[]>("/assets/find-assets?nameOrContract=pepe");
    const byContract = requestBody<Asset[]>(
      `/assets/find-assets?nameOrContract=${pepe.contractAddress}`
    );

    expect(resolveAssetTrust(pepe)).toBe(false);
    expect(byContract).toEqual([pepe]);
  });

  it("pages search results without repeating the first page", () => {
    const firstPage = requestBody<Asset[]>("/assets/find-assets?skip=0");
    const secondPage = requestBody<Asset[]>("/assets/find-assets?skip=50");
    const firstPageIds = new Set(firstPage.map((asset) => asset.id));

    expect(firstPage).toHaveLength(50);
    expect(secondPage.some((asset) => firstPageIds.has(asset.id))).toBe(false);
  });

  it.each([
    ["evm", (platform: string) => platform !== "solana" && platform !== "the-open-network"],
    ["solana", (platform: string) => platform === "solana"],
    ["ton", (platform: string) => platform === "the-open-network"],
  ] as const)(
    "returns only %s balances for the matching address",
    (chainType, isExpectedPlatform) => {
      const { totalUsdAmount, walletTokens } = requestBody<{
        totalUsdAmount: number;
        walletTokens: WalletToken[];
      }>(`/wallet/assets/${DEMO_ADDRESSES[chainType]}`);
      const summedUsd = walletTokens.reduce((total, token) => total + Number(token.usdValue), 0);

      expect(walletTokens.length).toBeGreaterThan(0);
      expect(walletTokens.every((token) => isExpectedPlatform(token.chainLocalId!))).toBe(true);
      expect(totalUsdAmount).toBeCloseTo(summedUsd, 0);
    }
  );

  it("returns transaction history for the matching address type", () => {
    const history = requestBody<{ chainLocalId: string }[]>(
      `/wallet/transactions-history/${DEMO_ADDRESSES.solana}`
    );

    expect(history).toHaveLength(1);
    expect(history[0].chainLocalId).toBe("solana");
  });

  it("reports an unknown swap as pending, so the tracker keeps waiting", () => {
    expect(requestBody("/transaction/swap-status?ids=unknown")).toEqual({
      statuses: [{ swapIntentId: "unknown", status: "pending", externalId: undefined }],
    });
  });

  it("answers a rejected quote with 400 and the original error flag", () => {
    const response = handleDemoRequest(
      "/transaction/quote-swap",
      JSON.stringify({
        fromChainId: 1,
        toChainId: 1,
        swapFromContractAddress: "native",
        swapToContractAddress: "0xunknown",
        swapFromAmount: "1",
      })
    );

    expect(response).toEqual({ status: 400, body: { tokenNotSupported: true } });
  });

  it("answers unknown endpoints with 404", () => {
    expect(handleDemoRequest("/unknown").status).toBe(404);
  });
});

describe("installDemoApi", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("answers only the demo API and passes every other request through", async () => {
    vi.useFakeTimers();
    const browserFetch = vi.fn(async () => new Response("page"));
    window.fetch = browserFetch;
    installDemoApi();
    installDemoApi();

    const demoResponse = window.fetch("/demo-api/assets/chains-list");
    await vi.runAllTimersAsync();

    expect((await (await demoResponse).json())[1].name).toBe("Ethereum");
    expect(browserFetch).not.toHaveBeenCalled();

    await window.fetch("/swap");

    expect(browserFetch).toHaveBeenCalledTimes(1);
  });
});
