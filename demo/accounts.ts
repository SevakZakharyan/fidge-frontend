import type { ChainType } from "@/redux/features/walletSlice";

/** Placeholder addresses nobody holds a key for. The UI never offers to copy them. */
export const DEMO_ADDRESSES: Record<ChainType, string> = {
  evm: "0xde30000000000000000000000000000000de3000",
  solana: "FidgeDemoWa11etDoNotSendFunds11111111111111",
  ton: "UQDemoFidgeWalletDoNotSendFunds00000000000000000",
};

export const chainTypeForPlatform = (platform: string): ChainType => {
  if (platform === "solana") return "solana";
  if (platform === "the-open-network") return "ton";

  return "evm";
};

export const chainTypeForAddress = (address: string): ChainType => {
  if (address.startsWith("0x")) return "evm";
  if (address === DEMO_ADDRESSES.ton) return "ton";

  return "solana";
};
