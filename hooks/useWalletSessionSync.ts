import { useAppKitAccount, useAppKitState } from "@reown/appkit/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { addAccount, disconnect, setWalletAddress } from "@/redux/features/walletSlice";
import { useAppDispatch, useAppSelector, useAppStore } from "@/redux/hooks";
import MetaMaskService from "@/services/wallets/MetaMaskService";
import { isUserDisconnectPending } from "@/services/wallets/user-disconnect-intent";
import { clearAbandonedSession } from "@/services/wallets/wallet-session";
import { toastError } from "@/utils/toast";

/** AppKit reports "disconnected" for a moment while it restores a session after a page load. */
const STABLE_CONNECTION_MS = 1000;

/** How long a wallet may take to report its account after the picker closes. */
const CONNECTION_GRACE_MS = 1200;

/** Copies the accounts of a WalletConnect session into the store. It never changes the session. */
const useWalletConnectAccounts = () => {
  const dispatch = useAppDispatch();
  const provider = useAppSelector((state) => state.wallet.provider);
  // Asked per namespace. Without one, AppKit returns the active account, whichever chain it is on.
  const evm = useAppKitAccount({ namespace: "eip155" });
  const solana = useAppKitAccount({ namespace: "solana" });
  const { activeChain } = useAppKitState();
  const evmAddress = evm.isConnected ? evm.address : undefined;
  const solanaAddress = solana.isConnected ? solana.address : undefined;

  useEffect(() => {
    if (provider === "MetaMask" || provider === "TonConnect") return;
    if (isUserDisconnectPending()) return;

    if (evmAddress) {
      dispatch(addAccount({ address: evmAddress, chainType: "evm", provider: "WalletConnect" }));
    }

    if (solanaAddress) {
      dispatch(
        addAccount({ address: solanaAddress, chainType: "solana", provider: "WalletConnect" })
      );
    }

    // After a page load the EVM account can arrive first. Waiting for the active chain keeps it from
    // replacing a Solana account that is still being restored.
    if (!activeChain) return;

    // The active chain can be one without an account, for example after an abandoned attempt.
    const usesSolana = solanaAddress && (activeChain === "solana" || !evmAddress);
    const walletAddress = usesSolana ? solanaAddress : evmAddress;

    if (walletAddress) {
      dispatch(
        setWalletAddress({
          walletAddress,
          provider: "WalletConnect",
          chainType: usesSolana ? "solana" : "evm",
        })
      );
    }
  }, [dispatch, provider, evmAddress, solanaAddress, activeChain]);
};

/** Follows a disconnect that the user made in the wallet app. */
const useWalletSideDisconnect = () => {
  const dispatch = useAppDispatch();
  const { provider, walletAddress } = useAppSelector((state) => state.wallet);
  const { status } = useAppKitAccount();
  const wasConnected = useRef(false);

  useEffect(() => {
    if (provider === "MetaMask" || provider === "TonConnect") return;

    if (status === "connected") {
      const timer = setTimeout(() => {
        wasConnected.current = true;
      }, STABLE_CONNECTION_MS);

      return () => clearTimeout(timer);
    }

    if (status === "disconnected" && wasConnected.current && walletAddress) {
      wasConnected.current = false;
      dispatch(disconnect());
    }
  }, [status, provider, walletAddress, dispatch]);
};

/** Cleans up and tells the user when the wallet picker closes after a failed attempt. */
const useAbandonedConnection = () => {
  const store = useAppStore();
  const t = useTranslations();
  const { open: isPickerOpen } = useAppKitState();
  const { status, isConnected } = useAppKitAccount();
  const hasAttempted = useRef(false);
  const wasPickerOpen = useRef(false);
  const isConnectedRef = useRef(false);

  useEffect(() => {
    isConnectedRef.current = isConnected;

    // Opening the picker and closing it again is not an attempt.
    if (status === "connecting" || status === "reconnecting") hasAttempted.current = true;
  }, [status, isConnected]);

  useEffect(() => {
    const hasJustClosed = wasPickerOpen.current && !isPickerOpen;
    wasPickerOpen.current = isPickerOpen;
    if (!hasJustClosed || !hasAttempted.current) return;

    const timer = setTimeout(() => {
      hasAttempted.current = false;
      if (store.getState().wallet.walletAddress || isConnectedRef.current) return;

      void clearAbandonedSession(store);
      toastError(t("wallet.connect.couldNotConnect"));
    }, CONNECTION_GRACE_MS);

    return () => clearTimeout(timer);
  }, [isPickerOpen, store, t]);
};

/** Follows an account change made inside MetaMask. */
const useMetaMaskAccountChange = () => {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const provider = useAppSelector((state) => state.wallet.provider);

  useEffect(() => {
    if (provider !== "MetaMask") return;

    const metaMask = MetaMaskService.getInstance().sdk?.getProvider();
    if (!metaMask) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const [evmAddress] = accounts as string[];
      if (!evmAddress) return;

      const { activeChainType } = store.getState().wallet;
      dispatch(addAccount({ address: evmAddress, chainType: "evm", provider: "MetaMask" }));

      if (activeChainType !== "solana") {
        dispatch(
          setWalletAddress({ walletAddress: evmAddress, provider: "MetaMask", chainType: "evm" })
        );
      }
    };

    metaMask.on("accountsChanged", handleAccountsChanged);

    return () => {
      metaMask.removeListener("accountsChanged", handleAccountsChanged);
    };
  }, [dispatch, store, provider]);
};

/**
 * Keeps the store in step with what happens inside the wallets. The wallets are the source of truth;
 * the store only reflects them. Must be mounted once.
 */
export const useWalletSessionSync = () => {
  useWalletConnectAccounts();
  useWalletSideDisconnect();
  useAbandonedConnection();
  useMetaMaskAccountChange();
};
