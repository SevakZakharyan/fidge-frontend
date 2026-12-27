import { ALL_NETWORKS_LOCAL_ID, SOLANA_CHAIN_ID, TON_CHAIN_ID } from "@/shared";

/** Every supported chain except Solana and TON is an EVM chain. */
export function isEvmChainId(chainId: number | null | undefined): boolean {
  return chainId != null && chainId !== SOLANA_CHAIN_ID && chainId !== TON_CHAIN_ID;
}

/**
 * The network a token picker starts with. Solana and TON only swap within their own chain, so the
 * picker for the bought token starts there.
 */
export function initialPickerChainLocalId(
  side: string,
  sourceChainId: number | null | undefined,

  resolveChainLocalId: (chainId: number) => string | undefined
): string {
  if (side !== "swapTo") return ALL_NETWORKS_LOCAL_ID;

  if (sourceChainId != null && !isEvmChainId(sourceChainId)) {
    return resolveChainLocalId(sourceChainId) ?? ALL_NETWORKS_LOCAL_ID;
  }

  return ALL_NETWORKS_LOCAL_ID;
}

/**
 * Whether a chain cannot receive a swap from the source chain. Cross-chain swaps only work between
 * EVM chains. Such chains stay visible in the picker but cannot be selected.
 */
export function isDestChainDisabledForSource(
  srcChainId: number | null | undefined,
  destChainId: number | null | undefined
): boolean {
  if (srcChainId == null || destChainId == null) return false;
  if (srcChainId === destChainId) return false;

  return !(isEvmChainId(srcChainId) && isEvmChainId(destChainId));
}
