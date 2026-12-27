import { getConnections, disconnect } from "wagmi/actions";

import { config } from "@/config/wagmi";
import { isSessionAlreadyGone } from "@/utils/wallet-connect-errors";

/**
 * Closes every wagmi connection. AppKit's own disconnect can leave one registered, and the next
 * connection then fails with "Connector already connected".
 */
async function resetWagmiConnections(): Promise<void> {
  try {
    const connections = getConnections(config);

    await Promise.all(
      connections.map((connection) =>
        disconnect(config, { connector: connection.connector }).catch(() => {})
      )
    );
  } catch {
    // The next connection attempt reports its own error.
  }
}

interface AppKitLike {
  getIsConnectedState?: () => boolean;
  disconnect: () => Promise<void>;
}

/**
 * Disconnects wagmi and AppKit, and never throws. wagmi goes first because it owns the
 * WalletConnect session. AppKit can still report that session as connected for a moment and then
 * fail to close it, which is harmless.
 */
export async function teardownWalletConnectAndWagmi(
  sdk: AppKitLike | null | undefined
): Promise<void> {
  await resetWagmiConnections();

  if (!sdk?.getIsConnectedState?.()) return;

  try {
    await sdk.disconnect();
  } catch (error) {
    if (!isSessionAlreadyGone(error)) console.error("Could not disconnect AppKit", error);
  }
}
