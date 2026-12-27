import { isDemoMode } from "@/demo/config";

/** Transaction pages by chain id. TON is missing because its wallets return no transaction hash. */
const EXPLORER_TX_BASE_BY_CHAIN_ID: Record<number, string> = {
  1: "https://etherscan.io/tx/",
  10: "https://optimistic.etherscan.io/tx/",
  56: "https://bscscan.com/tx/",
  100: "https://gnosisscan.io/tx/",
  137: "https://polygonscan.com/tx/",
  324: "https://explorer.zksync.io/tx/",
  501: "https://solscan.io/tx/",
  8453: "https://basescan.org/tx/",
  42161: "https://arbiscan.io/tx/",
  43114: "https://snowtrace.io/tx/",
};

export const explorerTxUrl = (chainId: number, hash: string | undefined | null): string | null => {
  if (!hash || isDemoMode) return null;
  const base = EXPLORER_TX_BASE_BY_CHAIN_ID[chainId];

  return base ? base + hash : null;
};
