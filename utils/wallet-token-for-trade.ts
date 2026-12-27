import type { WalletToken } from "@/redux/features/walletSlice";
import type { Chain } from "@/shared";
import type Asset from "@/types/asset";

/** Finds the user's holding of a token from the catalog. */
export const findWalletTokenForAsset = (
  walletAssets: WalletToken[] | undefined,
  { platform, contractAddress }: Pick<Asset, "platform" | "contractAddress">
): WalletToken | undefined => {
  const tokenAddress = contractAddress === "native" ? null : contractAddress;

  return walletAssets?.find(
    (walletToken) =>
      walletToken.chainLocalId === platform && walletToken.tokenAddress === tokenAddress
  );
};

/** Finds the user's holding of a token selected for a swap, which is stored with a numeric chain id. */
export const findWalletTokenForTradeSelection = (
  walletAssets: WalletToken[] | undefined,
  chains: Record<string, Chain>,
  contractAddress: string | null | undefined,
  chainId: number | null | undefined
): WalletToken | null => {
  if (contractAddress == null || chainId == null) return null;

  const platform = Object.values(chains).find((chain) => chain.chainId === chainId)?.chainLocalId;

  if (!platform) return null;

  return findWalletTokenForAsset(walletAssets, { platform, contractAddress }) ?? null;
};
