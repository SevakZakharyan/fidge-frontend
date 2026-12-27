import type { WalletTransaction } from "@/types/wallet-history";

export const fetchWalletHistory = async (walletAddress: string): Promise<WalletTransaction[]> => {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL}/wallet/transactions-history/${walletAddress}`
  );

  if (!response.ok) {
    throw new Error(`Failed to load the wallet history (${response.status})`);
  }

  return response.json();
};
