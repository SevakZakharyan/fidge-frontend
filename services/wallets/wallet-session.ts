import { disconnect } from "@/redux/features/walletSlice";
import type { AppStore } from "@/redux/store";
import MetaMaskService from "@/services/wallets/MetaMaskService";
import TonWalletService from "@/services/wallets/TonWalletService";
import { markUserDisconnect } from "@/services/wallets/user-disconnect-intent";
import WalletConnectService from "@/services/wallets/WalletConnectService";
import { teardownWalletConnectAndWagmi } from "@/utils/wagmi-connections";

/**
 * Closes a session that was started but never led to a connected wallet. Left open, it silently
 * blocks the next attempt. Does nothing while a wallet is connected.
 */
export const clearAbandonedSession = async (store: AppStore): Promise<void> => {
  if (store.getState().wallet.walletAddress) return;

  await teardownWalletConnectAndWagmi(WalletConnectService.getInstance().sdk);

  const { walletAddress, provider } = store.getState().wallet;
  if (!walletAddress && provider) store.dispatch(disconnect());
};

/** Disconnects on the user's request. Every connector is closed, not only the active one. */
export const disconnectWallet = (store: AppStore): void => {
  // The connectors need a moment to close. Until then they still report an account, which would
  // otherwise be restored right after the user disconnected it.
  markUserDisconnect();
  store.dispatch(disconnect());

  void teardownWalletConnectAndWagmi(WalletConnectService.getInstance().sdk);
  TonWalletService.getInstance()
    .disconnect()
    .catch((error) => console.warn("Failed to close the TON session", error));
  MetaMaskService.getInstance().resetConnection();
};
