import { useEffect, useRef } from "react";

import { APPKIT_WALLET_SHORTCUTS } from "@/config/appkit-wallets";
import useWalletConnection from "@/hooks/useWalletConnection";
import {
  CONNECT_MARKER_PARAM,
  hasWalletConnector,
  isInsideWalletInAppBrowser,
} from "@/services/wallets/wallet-deeplink";
import { waitUntil } from "@/utils/wait-until";

const CONNECTOR_TIMEOUT_MS = 8000;

/** Reads the wallet to connect from the address bar and removes it, so a reload does not reconnect. */
const takeWalletFromUrl = (): string | null => {
  const url = new URL(window.location.href);
  const walletId = url.searchParams.get(CONNECT_MARKER_PARAM);

  if (walletId) {
    url.searchParams.delete(CONNECT_MARKER_PARAM);
    window.history.replaceState({}, "", url);
  }

  return walletId;
};

/**
 * Finishes a connection that continued in a wallet's own browser. On phones, Phantom and Solflare can
 * only connect from there, so the site reopens itself inside the wallet with the wallet's id in the URL.
 */
export const useInAppBrowserConnect = () => {
  const { connectToWalletButton } = useWalletConnection();
  const connectRef = useRef(connectToWalletButton);

  useEffect(() => {
    connectRef.current = connectToWalletButton;
  });

  useEffect(() => {
    const walletId = takeWalletFromUrl();
    const wallet = APPKIT_WALLET_SHORTCUTS.find(({ id }) => id === walletId);
    if (!wallet || !isInsideWalletInAppBrowser(wallet.explorerId)) return;

    // The wallet registers itself shortly after the page loads.
    void waitUntil(() => hasWalletConnector(wallet.explorerId), CONNECTOR_TIMEOUT_MS).then(() =>
      connectRef.current(wallet)
    );
  }, []);
};
