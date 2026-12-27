import type { WalletState } from "@/redux/features/walletSlice";
import { SOLANA_CHAIN_ID, TON_CHAIN_ID } from "@/shared";

/**
 * Whether the connected wallet can sign a swap from this chain. TON swaps need a TON wallet, and a
 * TON wallet cannot sign anything else.
 */
export function isWalletCompatibleWithSourceChain(
  wallet: WalletState,
  fromChainId: number
): boolean {
  const isTonSwap = fromChainId === TON_CHAIN_ID;
  const connectedViaTon = wallet.provider === "TonConnect";

  return isTonSwap === connectedViaTon;
}

/**
 * Address that signs / funds the swap on the source chain (EVM EOA or Solana pubkey).
 */
export function walletAddressForSwapFrom(wallet: WalletState, fromChainId: number): string | null {
  // TON is signed by the TON Connect wallet only — never fall back to an EVM/Solana address.
  if (fromChainId === TON_CHAIN_ID) {
    const ton = wallet.accounts.find((a) => a.chainType === "ton");

    if (ton?.address) {
      return ton.address;
    }

    if (wallet.activeChainType === "ton" && wallet.walletAddress) {
      return wallet.walletAddress;
    }

    return null;
  }

  if (fromChainId !== SOLANA_CHAIN_ID) {
    return wallet.walletAddress || null;
  }

  const sol = wallet.accounts.find((a) => a.chainType === "solana");

  if (sol?.address) {
    return sol.address;
  }

  if (wallet.activeChainType === "solana" && wallet.walletAddress) {
    return wallet.walletAddress;
  }

  return null;
}
