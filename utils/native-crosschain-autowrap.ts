import { coingeckoPlatformForChainId, wrappedNativeForChainId, WrappedNativeToken } from "@/shared";

/** Identifies a sold token, to remember that the user undid its replacement. */
export function autoWrapKey(
  chainId: number | null | undefined,
  contractAddress: string | null | undefined
): string {
  return `${chainId ?? ""}:${String(contractAddress ?? "").toLowerCase()}`;
}

type AutoWrapDecision =
  /** Not a native token sold across chains, or the user undid the replacement. */
  | { kind: "ignore" }
  /** The native token can be sold directly. */
  | { kind: "allow" }
  /** The native token cannot be sold on this route, and it has no wrapped version. */
  | { kind: "block" }
  /** The native token cannot be sold on this route, but its wrapped version can. */
  | { kind: "wrap"; platform: string; wrapped: WrappedNativeToken };

interface AutoWrapInput {
  fromChainId: number | null | undefined;
  toChainId: number | null | undefined;
  fromContractAddress: string | null | undefined;
  /** The {@link autoWrapKey} of a token the user switched back to. */
  suppressedKey?: string | null;
  /** Set once the backend has said that it cannot sell the native token on this route. */
  nativeCrossChainUnsupported?: boolean;
}

/**
 * Decides what happens to a native token that is sold across chains. It is sold directly unless the
 * backend has said that this route needs the wrapped version.
 */
export function decideNativeCrossChainAutoWrap(input: AutoWrapInput): AutoWrapDecision {
  const { fromChainId, toChainId, fromContractAddress, suppressedKey } = input;

  const isCrossChain =
    fromChainId != null && toChainId != null && Number(fromChainId) !== Number(toChainId);
  const isNativeSrc = fromContractAddress === "native";

  if (!isCrossChain || !isNativeSrc) {
    return { kind: "ignore" };
  }

  if (suppressedKey && suppressedKey === autoWrapKey(fromChainId, fromContractAddress)) {
    return { kind: "ignore" };
  }

  if (!input.nativeCrossChainUnsupported) {
    return { kind: "allow" };
  }

  const wrapped = wrappedNativeForChainId(Number(fromChainId));
  const platform = coingeckoPlatformForChainId(Number(fromChainId));

  if (!wrapped || !platform) {
    return { kind: "block" };
  }

  return { kind: "wrap", platform, wrapped };
}
