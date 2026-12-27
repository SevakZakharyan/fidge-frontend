type WalletChainType = "evm" | "solana";

interface AttachSecondNamespaceDeps {
  /** Connects the wallet on the active namespace. */
  connect: () => Promise<unknown>;
  /** Switches the active namespace so the next `connect()` targets it. */
  switchToChainType: (chainType: WalletChainType) => Promise<void>;
  /** The namespace that is already connected. It stays the active one. */
  firstChainType: WalletChainType;
  /** Called when the wallet has no account on the second namespace. */
  onUnavailable?: (err: unknown) => void;
}

export function chainTypeFromNamespace(chainNamespace: string): WalletChainType {
  return chainNamespace === "solana" ? "solana" : "evm";
}

/**
 * AppKit connects a wallet on one namespace at a time, so this connects the other one too and gives
 * the user both accounts. Do not await it while connecting: the wallet may ask for a second
 * approval, and the first account should show right away. Wallets with an account on one namespace
 * only keep that one.
 */
export async function attachSecondNamespace(deps: AttachSecondNamespaceDeps): Promise<void> {
  const other: WalletChainType = deps.firstChainType === "solana" ? "evm" : "solana";

  try {
    await deps.switchToChainType(other);
    await deps.connect();
  } catch (err) {
    deps.onUnavailable?.(err);
  } finally {
    await deps.switchToChainType(deps.firstChainType).catch(() => {});
  }
}
