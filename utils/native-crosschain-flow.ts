import { SOLANA_CHAIN_ID, TON_CHAIN_ID, wrappedNativeForChainId } from "@/shared";

/** One step of the diagram: native token, wrapped token, bought token. */
export interface CrossChainFlowNode {
  kind: "native" | "wrapped" | "destination";
  symbol: string;
  logoUrl: string | null;
  chainId: number | null;
  chainLogoUrl: string | null;
}

interface NativeCrossChainFlow {
  source: CrossChainFlowNode;
  wrapped: CrossChainFlowNode;
  destination: CrossChainFlowNode;
  destinationChainName: string | null;
}

export interface FlowSelection {
  contractAddress: string | null;
  chainId: number | null;
  symbol: string | null;
  logoUrl: string | null;
}

interface BuildNativeCrossChainFlowInput {
  swapFrom: FlowSelection;
  swapTo: FlowSelection;
  chainLogoByChainId: (chainId: number | null | undefined) => string | null;
  chainNameByChainId: (chainId: number | null | undefined) => string | null;
}

/**
 * Describes how a native token is sold across chains: it is wrapped first, and the wrapped token is
 * bridged. Returns `null` for every other swap.
 */
export function buildNativeCrossChainFlow(
  input: BuildNativeCrossChainFlowInput
): NativeCrossChainFlow | null {
  const { swapFrom, swapTo, chainLogoByChainId, chainNameByChainId } = input;

  const fromChainId = swapFrom.chainId;
  const toChainId = swapTo.chainId;

  const isCrossChain =
    fromChainId != null && toChainId != null && Number(fromChainId) !== Number(toChainId);
  const isNativeSrc = swapFrom.contractAddress === "native";
  const isEvmSource =
    fromChainId != null && fromChainId !== SOLANA_CHAIN_ID && fromChainId !== TON_CHAIN_ID;

  if (!isCrossChain || !isNativeSrc || !isEvmSource) {
    return null;
  }

  const wrapped = wrappedNativeForChainId(Number(fromChainId));
  if (!wrapped) {
    return null;
  }

  if (!swapFrom.symbol || !swapTo.contractAddress || !swapTo.symbol) {
    return null;
  }

  return {
    source: {
      kind: "native",
      symbol: swapFrom.symbol,
      logoUrl: swapFrom.logoUrl,
      chainId: fromChainId,
      chainLogoUrl: chainLogoByChainId(fromChainId),
    },
    wrapped: {
      kind: "wrapped",
      symbol: wrapped.symbol,
      // A wrapped token uses the icon of its native token.
      logoUrl: swapFrom.logoUrl,
      chainId: fromChainId,
      chainLogoUrl: null,
    },
    destination: {
      kind: "destination",
      symbol: swapTo.symbol,
      logoUrl: swapTo.logoUrl,
      chainId: toChainId,
      chainLogoUrl: chainLogoByChainId(toChainId),
    },
    destinationChainName: chainNameByChainId(toChainId),
  };
}
