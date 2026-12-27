import type { ChainType } from "@/redux/features/walletSlice";

export const CHAIN_TYPES: Record<ChainType, { label: string; icon: string }> = {
  evm: { label: "EVM", icon: "/icons/chains/ether.svg" },
  solana: { label: "Solana", icon: "/icons/chains/solana.svg" },
  ton: { label: "TON", icon: "/icons/chains/ton.svg" },
};
