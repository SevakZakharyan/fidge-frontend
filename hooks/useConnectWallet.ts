import { useTranslations } from "next-intl";

import { APPKIT_WALLET_SHORTCUTS } from "@/config/appkit-wallets";
import useWalletConnection from "@/hooks/useWalletConnection";
import { toastError } from "@/utils/toast";

/** Connects the wallet picked in a "Connect wallet" menu. */
export const useConnectWallet = (onConnected: () => void) => {
  const t = useTranslations("wallet");
  const walletConnection = useWalletConnection();

  const connect = (walletId: string) => {
    switch (walletId) {
      case "metamask":
        return walletConnection.connectToMetamask();
      case "walletconnect":
        return walletConnection.connectToWalletConnect();
      case "coinbase":
        return walletConnection.connectToCoinBase();
      case "ton":
        return walletConnection.connectToTon();
      default: {
        const shortcut = APPKIT_WALLET_SHORTCUTS.find(({ id }) => id === walletId);
        if (!shortcut) return;

        return walletConnection.connectToWalletButton(shortcut);
      }
    }
  };

  return async (walletId: string) => {
    try {
      await connect(walletId);
      onConnected();
    } catch (error) {
      console.error("Error connecting to wallet:", error);
      toastError(t("connect.failed"));
    }
  };
};
