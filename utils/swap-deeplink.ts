import type { ReadonlyURLSearchParams } from "next/navigation";

/**
 * The landing page passes the chosen pair and amount to `/swap` in the URL. The quote is not
 * passed, because the swap page always asks for a fresh one.
 */
export const SWAP_DEEPLINK_PARAMS = {
  from: "from",
  fromChain: "fromChain",
  to: "to",
  toChain: "toChain",
  amount: "amount",
} as const;

export interface SwapDeeplink {
  /** Contract address, or `native`. */
  from: string;
  fromChain: number;
  /** Contract address, or `native`. */
  to: string;
  toChain: number;
  /** Decimal string, empty when no amount was entered. */
  amount: string;
}

interface BuildSwapDeeplinkInput {
  from?: string | null;
  fromChain?: number | null;
  to?: string | null;
  toChain?: number | null;
  amount?: string | null;
}

/** Returns the plain swap page when the pair is incomplete. */
export function buildSwapDeeplink(input: BuildSwapDeeplinkInput, basePath = "/swap"): string {
  const { from, fromChain, to, toChain, amount } = input;

  if (!from || !to || fromChain == null || toChain == null) {
    return basePath;
  }

  const params = new URLSearchParams();
  params.set(SWAP_DEEPLINK_PARAMS.from, from);
  params.set(SWAP_DEEPLINK_PARAMS.fromChain, String(fromChain));
  params.set(SWAP_DEEPLINK_PARAMS.to, to);
  params.set(SWAP_DEEPLINK_PARAMS.toChain, String(toChain));

  if (amount && amount.trim() !== "") {
    params.set(SWAP_DEEPLINK_PARAMS.amount, amount.trim());
  }

  return `${basePath}?${params.toString()}`;
}

type ParamSource =
  | URLSearchParams
  | ReadonlyURLSearchParams
  | { get(_name: string): string | null };

/** Returns `null` unless both tokens and both chain ids are present and valid. */
export function parseSwapDeeplink(params: ParamSource | null | undefined): SwapDeeplink | null {
  if (!params) return null;

  const from = params.get(SWAP_DEEPLINK_PARAMS.from);
  const to = params.get(SWAP_DEEPLINK_PARAMS.to);
  const fromChainRaw = params.get(SWAP_DEEPLINK_PARAMS.fromChain);
  const toChainRaw = params.get(SWAP_DEEPLINK_PARAMS.toChain);
  const amount = params.get(SWAP_DEEPLINK_PARAMS.amount) ?? "";

  if (!from || !to || !fromChainRaw || !toChainRaw) {
    return null;
  }

  const fromChain = Number(fromChainRaw);
  const toChain = Number(toChainRaw);

  if (!Number.isFinite(fromChain) || !Number.isFinite(toChain)) {
    return null;
  }

  return { from, to, fromChain, toChain, amount: amount.trim() };
}
