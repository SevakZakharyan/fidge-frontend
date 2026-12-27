import type { ReactNode } from "react";

import type { WalletTab } from "@/components/header/connected-wallet/WalletTabs";
import type { ChainType, WalletAccount } from "@/redux/features/walletSlice";

/** Shared by the desktop and the mobile layout of the connected wallet panel. */
export interface WalletPanelProps {
  address: string;
  balance: string | null;
  accounts: WalletAccount[];
  activeChainType: ChainType;
  activeTab: WalletTab;
  onTabChange: (tab: WalletTab) => void;
  onSelectChainType: (chainType: ChainType) => void;
  onDisconnect: () => void;
  /** The list that belongs to the active tab. */
  children: ReactNode;
}
