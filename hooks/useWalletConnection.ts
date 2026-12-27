import { useAppKit } from "@reown/appkit/react";
import { createAppKitWalletButton } from "@reown/appkit-wallet-button";
import { useTonConnectUI } from "@tonconnect/ui-react";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

import type { WalletShortcut } from "@/config/appkit-wallets";
import {
  addAccount,
  type ChainType,
  setWalletAddress,
  switchActiveChain,
} from "@/redux/features/walletSlice";
import { useAppDispatch, useAppSelector, useAppStore } from "@/redux/hooks";
import MetaMaskService from "@/services/wallets/MetaMaskService";
import {
  attachSecondNamespace,
  chainTypeFromNamespace,
} from "@/services/wallets/multichain-connect";
import { clearUserDisconnect } from "@/services/wallets/user-disconnect-intent";
import { isMobileBrowser, redirectToWalletInAppBrowser } from "@/services/wallets/wallet-deeplink";
import { clearAbandonedSession } from "@/services/wallets/wallet-session";
import WalletConnectService from "@/services/wallets/WalletConnectService";
import { toastError } from "@/utils/toast";
import { waitUntil } from "@/utils/wait-until";
import { isWalletUserRejection } from "@/utils/wallet-connect-errors";

/** Everything a visitor can do to connect a wallet or change its active chain. */
const useWalletConnection = () => {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const provider = useAppSelector((state) => state.wallet.provider);
  const t = useTranslations();
  const { open: openWalletPicker } = useAppKit();
  const [walletButton] = useState(createAppKitWalletButton);
  const [tonConnectUI] = useTonConnectUI();

  const attemptConnection = async (connect: () => Promise<void>): Promise<void> => {
    clearUserDisconnect();

    try {
      await connect();
    } catch (error) {
      // Closing the wallet window is a choice, not a problem to report.
      if (isWalletUserRejection(error)) return;

      console.error("Failed to connect the wallet:", error);
      toastError(t("wallet.connect.failed"));
    }
  };

  const connectToMetamask = () =>
    attemptConnection(async () => {
      const metaMask = MetaMaskService.getInstance();
      await metaMask.connect();

      const [evmAddress] = metaMask.getAccounts();
      const solanaAddress = metaMask.getSolanaAddress();
      if (!evmAddress) throw new Error("MetaMask returned no account");

      dispatch(addAccount({ address: evmAddress, chainType: "evm", provider: "MetaMask" }));

      if (solanaAddress) {
        dispatch(addAccount({ address: solanaAddress, chainType: "solana", provider: "MetaMask" }));
      }

      const staysOnSolana = store.getState().wallet.activeChainType === "solana" && solanaAddress;

      dispatch(
        setWalletAddress({
          walletAddress: staysOnSolana ? solanaAddress : evmAddress,
          provider: "MetaMask",
          chainType: staysOnSolana ? "solana" : "evm",
        })
      );
    });

  const connectToWalletConnect = () =>
    attemptConnection(async () => {
      await clearAbandonedSession(store);
      // Resolves when the picker opens. `useWalletSessionSync` registers the wallet once it connects.
      await openWalletPicker({ view: "Connect" });
    });

  /** The wallet buttons load in the background, so the very first click may have to wait for them. */
  const waitForWalletButton = async (): Promise<void> => {
    if (!(await waitUntil(() => walletButton.isReady()))) {
      throw new Error("AppKit wallet buttons did not load");
    }
  };

  const connectToCoinBase = () =>
    attemptConnection(async () => {
      await clearAbandonedSession(store);
      await waitForWalletButton();
      await walletButton.connect("coinbase");
    });

  /** Connects one specific wallet: its extension if installed, otherwise its QR code or app. */
  const connectToWalletButton = ({ id, explorerId, primaryChain, multichain }: WalletShortcut) =>
    attemptConnection(async () => {
      await clearAbandonedSession(store);

      // Some mobile wallets can only connect from inside their own browser. The page is leaving then.
      if (isMobileBrowser() && redirectToWalletInAppBrowser(explorerId, id)) return;

      await waitForWalletButton();

      const walletConnect = WalletConnectService.getInstance();
      // The primary chain goes first: a Solana-only Phantom account fails when asked for EVM.
      await walletConnect.switchToChainType(primaryChain);

      const connection = await walletButton.connect(id);
      const firstChainType = chainTypeFromNamespace(connection.chainNamespace);

      dispatch(
        setWalletAddress({
          walletAddress: connection.address,
          provider: "WalletConnect",
          chainType: firstChainType,
        })
      );

      if (!multichain) return;

      // Not awaited: the second account can need another approval, and the first one is ready to use.
      void attachSecondNamespace({
        connect: () => walletButton.connect(id),
        switchToChainType: (chainType) => walletConnect.switchToChainType(chainType),
        firstChainType,
        onUnavailable: (error) => {
          if (!isWalletUserRejection(error)) {
            console.warn(`${id}: second namespace unavailable`, error);
          }
        },
      }).finally(() => dispatch(switchActiveChain(firstChainType)));
    });

  const connectToTon = () => attemptConnection(() => tonConnectUI.openModal());

  /** Resolves to whether the chain was switched. On failure the wallet stays where it was. */
  const switchChainType = useCallback(
    async (chainType: ChainType): Promise<boolean> => {
      // Only a WalletConnect session signs on one chain type at a time.
      if (provider === "WalletConnect" && chainType !== "ton") {
        try {
          await WalletConnectService.getInstance().switchToChainType(chainType);
        } catch (error) {
          if (!isWalletUserRejection(error)) {
            console.error("Failed to switch the wallet chain:", error);
            toastError(t("SwapConfirmation.chain.cantSwitch"));
          }

          return false;
        }
      }

      dispatch(switchActiveChain(chainType));

      return true;
    },
    [dispatch, provider, t]
  );

  return {
    connectToMetamask,
    connectToWalletConnect,
    connectToCoinBase,
    connectToWalletButton,
    connectToTon,
    switchChainType,
  };
};

export default useWalletConnection;
