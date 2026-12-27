import { Page } from "@playwright/test";

export interface MockSolanaWalletOptions {
  name: string;
  icon?: string;
  /** 32-byte public key, as a plain number array (Uint8Array isn't structured-cloneable through
   * addInitScript's argument serialization, so it's rebuilt inside the page). */
  publicKeyBytes?: number[];
}

/**
 * Registers a fake Solana Wallet Standard wallet (the discovery mechanism
 * `@reown/appkit-adapter-solana` uses via `@wallet-standard/app` — the Solana analogue of EIP-6963).
 * Announced via `wallet-standard:register-wallet`, with a `standard:connect` feature that resolves
 * immediately — no real wallet, keys, or funds involved.
 *
 * Scope: connect only. `solana:signTransaction` / `solana:signAndSendTransaction` are present (their
 * key must exist for `@solana/wallet-adapter-base`'s compatibility filter to accept the wallet at
 * all) but throw if actually invoked — tests must never sign or broadcast a real transaction.
 */
export async function installMockSolanaWallet(
  page: Page,
  options: MockSolanaWalletOptions
): Promise<void> {
  const {
    name,
    icon = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=",
    publicKeyBytes = new Array(32).fill(0x11),
  } = options;

  await page.addInitScript(
    ({ name, icon, publicKeyBytes }) => {
      const publicKey = new Uint8Array(publicKeyBytes);
      const listeners = new Set<(props: any) => void>();

      const account = {
        address: name + "-mock-account",
        publicKey,
        chains: ["solana:mainnet"],
        features: ["solana:signTransaction", "solana:signAndSendTransaction"],
      };

      const wallet = {
        version: "1.0.0",
        name,
        icon,
        chains: ["solana:mainnet"],
        accounts: [] as (typeof account)[],
        features: {
          "standard:connect": {
            version: "1.0.0",
            connect: async () => {
              wallet.accounts = [account];
              listeners.forEach((cb) => cb({ accounts: wallet.accounts }));

              return { accounts: wallet.accounts };
            },
          },
          "standard:disconnect": {
            version: "1.0.0",
            disconnect: async () => {
              wallet.accounts = [];
              // Real Wallet Standard wallets emit a `change` with the now-empty account
              // list so the dapp (AppKit's Solana adapter) learns the session ended.
              // Without this the adapter keeps reporting the wallet connected, and
              // Fidge's reflection effect immediately resurrects the just-disconnected
              // account — making a UI disconnect impossible to test.
              listeners.forEach((cb) => cb({ accounts: wallet.accounts }));
            },
          },
          "standard:events": {
            version: "1.0.0",
            on: (event: string, cb: (props: any) => void) => {
              listeners.add(cb);

              return () => listeners.delete(cb);
            },
          },
          // Present only to satisfy isWalletAdapterCompatibleStandardWallet's feature-key
          // check — deliberately unimplemented, since tests must stop before any signing.
          "solana:signTransaction": {
            version: "1.0.0",
            signTransaction: async () => {
              throw new Error("[mock-wallet] signing not supported in E2E mock");
            },
          },
        },
      };

      const registerWithApp = (register: (...wallets: any[]) => void) => register(wallet);

      window.addEventListener("wallet-standard:app-ready", ((event: CustomEvent) => {
        registerWithApp(event.detail.register);
      }) as EventListener);

      window.dispatchEvent(
        new CustomEvent("wallet-standard:register-wallet", {
          detail: (callback: (api: { register: (...wallets: any[]) => void }) => void) =>
            callback({ register: registerWithApp }),
        })
      );
    },
    { name, icon, publicKeyBytes }
  );
}
