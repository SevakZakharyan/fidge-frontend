import type { Chain } from "@/shared";
import type { WalletToken } from "@/redux/features/walletSlice";

interface TokenChainBadge {
  name: string;
  logoUrl: string;
}

/** The network badge of a wallet token, or `null` when the network is unknown or has no logo. */
export function resolveTokenChainBadge(
  token: Pick<WalletToken, "chainLocalId">,
  chains: Record<string, Chain>
): TokenChainBadge | null {
  const chain = token.chainLocalId ? chains[token.chainLocalId] : undefined;
  if (!chain || !chain.logoUrl) return null;

  return { name: chain.name, logoUrl: chain.logoUrl };
}
