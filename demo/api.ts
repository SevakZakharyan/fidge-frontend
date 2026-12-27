import BigNumber from "bignumber.js";

import { chainTypeForAddress, chainTypeForPlatform } from "@/demo/accounts";
import { DEMO_API_BASE_URL } from "@/demo/config";
import { DEMO_CHAINS } from "@/demo/data/chains";
import { DEMO_TOKENS, demoTokenKey, findDemoTokenByKey, type DemoToken } from "@/demo/data/tokens";
import { DEMO_TOP_ASSETS } from "@/demo/data/top-assets";
import { buildDemoQuote, demoNetworkCost } from "@/demo/quote";
import { getDemoState, type DemoActivity } from "@/demo/state";
import type { WalletToken } from "@/redux/features/walletSlice";
import { ALL_NETWORKS_LOCAL_ID, NETWORK_TO_CHAIN_HEX } from "@/shared";
import type Asset from "@/types/asset";

const SEARCH_PAGE_SIZE = 50;
const RESPONSE_DELAY_MS = { min: 250, max: 650 };

interface DemoResponse {
  status: number;
  body: unknown;
}

const ok = (body: unknown): DemoResponse => ({ status: 200, body });

const toAsset = (token: DemoToken): Asset => ({
  id: demoTokenKey(token.platform, token.contractAddress),
  assetLocalId: token.symbol.toLowerCase(),
  name: token.name,
  logoSrc: token.logoSrc,
  symbol: token.symbol,
  platform: token.platform,
  contractAddress: token.contractAddress,
  decimals: token.decimals,
  // The original catalog ranks the highest `order` first.
  order: token.isCurated ? DEMO_TOKENS.length - DEMO_TOKENS.indexOf(token) : null,
  favorite: token.isCurated,
  verifiedContract: token.isCurated,
});

const isOnNetwork = (token: DemoToken, networkLocalId: string | null): boolean =>
  !networkLocalId || networkLocalId === ALL_NETWORKS_LOCAL_ID || token.platform === networkLocalId;

const listCuratedAssets = (params: URLSearchParams): Asset[] =>
  DEMO_TOKENS.filter(
    (token) => token.isCurated && isOnNetwork(token, params.get("networkLocalId"))
  ).map(toAsset);

const searchAssets = (params: URLSearchParams): Asset[] => {
  const query = (params.get("nameOrContract") ?? "").trim().toLowerCase();
  const skip = Number(params.get("skip") ?? 0);

  return DEMO_TOKENS.filter((token) => isOnNetwork(token, params.get("platform")))
    .filter((token) =>
      [token.name, token.symbol, token.contractAddress].some((field) =>
        field.toLowerCase().includes(query)
      )
    )
    .slice(skip, skip + SEARCH_PAGE_SIZE)
    .map(toAsset);
};

const getWalletAssets = (address: string) => {
  const chainType = chainTypeForAddress(address);
  const { balances } = getDemoState();
  const holdings = DEMO_TOKENS.filter((token) => chainTypeForPlatform(token.platform) === chainType)
    .map((token) => {
      const balance = new BigNumber(
        balances[demoTokenKey(token.platform, token.contractAddress)] ?? "0"
      );

      return { token, balance, usdValue: balance.times(token.usdPrice) };
    })
    .filter(({ balance }) => balance.gt(0))
    .sort((first, second) => second.usdValue.comparedTo(first.usdValue));

  const totalUsd = holdings.reduce((total, { usdValue }) => total.plus(usdValue), new BigNumber(0));

  const walletTokens = holdings.map(({ token, balance, usdValue }): WalletToken => {
    const isNative = token.contractAddress === "native";
    const usdPrice = Number(token.usdPrice);

    return {
      tokenAddress: isNative ? null : token.contractAddress,
      name: token.name,
      symbol: token.symbol,
      logo: token.logoSrc,
      thumbnail: token.logoSrc,
      decimals: token.decimals,
      balance: balance.times(new BigNumber(10).pow(token.decimals)).toFixed(0),
      balanceFormatted: balance.toFixed(),
      possibleSpam: false,
      verifiedContract: token.isCurated,
      nativeToken: isNative,
      catalogTrust: token.isCurated ? "trusted" : "unlisted",
      usdPrice,
      usdPrice24hrPercentChange: token.priceChange24h,
      usdPrice24hrUsdChange: (usdPrice * token.priceChange24h) / 100,
      usdValue: usdValue.toFixed(2),
      usdValue24hrUsdChange: (Number(usdValue.toFixed(2)) * token.priceChange24h) / 100,
      portfolioPercentage: Number(usdValue.div(totalUsd).times(100).toFixed(2)),
      totalSupply: null,
      totalSupplyFormatted: null,
      percentageRelativeToTotalSupply: null,
      chainHexId: NETWORK_TO_CHAIN_HEX[token.platform] ?? token.platform,
      chainLocalId: token.platform,
    };
  });

  return { totalUsdAmount: Number(totalUsd.toFixed(2)), walletTokens };
};

const toHistoryLeg = (movement: DemoActivity["outgoing"], direction: "send" | "receive") => {
  const token = movement && findDemoTokenByKey(movement.tokenKey);

  if (!token) {
    return null;
  }

  return {
    platform: token.platform,
    address: token.contractAddress === "native" ? null : token.contractAddress,
    token_symbol: token.symbol,
    token_logo: token.logoSrc,
    value_formatted: movement.amount,
    direction,
  };
};

const toHistoryItem = (activity: DemoActivity) => {
  const sent = toHistoryLeg(activity.outgoing, "send");
  const received = toHistoryLeg(activity.incoming, "receive");
  const primaryLeg = sent ?? received;

  if (!primaryLeg) {
    return null;
  }

  const isCrossChain = Boolean(sent && received && sent.platform !== received.platform);
  const isTokenTransfer = activity.kind !== "swap" && primaryLeg.address !== null;
  const isNativeTransfer = activity.kind !== "swap" && primaryLeg.address === null;

  return {
    hash: activity.hash,
    chainLocalId: primaryLeg.platform,
    blockTimestamp: new Date(activity.timestamp).toISOString(),
    transactionFee: isCrossChain ? "0" : demoNetworkCost(primaryLeg.platform).toFixed(),
    category: activity.kind === "swap" ? "swap" : `token ${activity.kind}`,
    swap: activity.kind === "swap" ? { sent, received } : null,
    erc20Transfers: isTokenTransfer ? [primaryLeg] : [],
    nativeTransfers: isNativeTransfer ? [primaryLeg] : [],
  };
};

const getTransactionHistory = (address: string) =>
  getDemoState()
    .activity.map(toHistoryItem)
    .filter((item) => item !== null)
    .filter((item) => chainTypeForPlatform(item.chainLocalId) === chainTypeForAddress(address));

const getSwapStatuses = (params: URLSearchParams) => {
  const { swaps } = getDemoState();

  return {
    statuses: (params.get("ids") ?? "")
      .split(",")
      .filter(Boolean)
      .map((swapIntentId) => ({
        swapIntentId,
        status: swaps[swapIntentId]?.settled ? "completed" : "pending",
        externalId: swaps[swapIntentId]?.hash,
      })),
  };
};

/** Answers the original backend's endpoints from local demo data. */
export const handleDemoRequest = (path: string, requestBody?: string): DemoResponse => {
  const { pathname, searchParams } = new URL(path, "http://demo.local");
  const walletMatch = pathname.match(/^\/wallet\/(assets|transactions-history)\/([^/]+)$/);

  if (walletMatch) {
    const [, resource, address] = walletMatch;

    return ok(resource === "assets" ? getWalletAssets(address) : getTransactionHistory(address));
  }

  switch (pathname) {
    case "/assets/chains-list":
      return ok(DEMO_CHAINS);
    case "/assets/top-volatile":
      return ok(DEMO_TOP_ASSETS);
    case "/assets/favorites":
      return ok(listCuratedAssets(searchParams));
    case "/assets/find-assets":
      return ok(searchAssets(searchParams));
    case "/transaction/swap-status":
      return ok(getSwapStatuses(searchParams));
    case "/transaction/quote-swap": {
      const result = buildDemoQuote(JSON.parse(requestBody ?? "{}"));

      return result.ok ? ok(result.quote) : { status: 400, body: result.error };
    }
    default:
      return { status: 404, body: { message: `No demo response for ${pathname}` } };
  }
};

const responseDelay = (): Promise<void> => {
  const { min, max } = RESPONSE_DELAY_MS;

  return new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));
};

let isInstalled = false;

/** Routes only the app's own API calls to {@link handleDemoRequest}; every other request is untouched. */
export const installDemoApi = (): void => {
  if (isInstalled || typeof window === "undefined") {
    return;
  }

  isInstalled = true;
  const browserFetch = window.fetch.bind(window);

  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);

    if (!url.startsWith(`${DEMO_API_BASE_URL}/`)) {
      return browserFetch(input, init);
    }

    await responseDelay();
    const { status, body } = handleDemoRequest(
      url.slice(DEMO_API_BASE_URL.length),
      init?.body as string | undefined
    );

    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };
};
