import { Page } from "@playwright/test";

export interface MockEvmWalletOptions {
  /** EIP-6963 rdns — must match what AppKit's wallet registry reports for named wallets
   * (captured live from `/getWallets`: io.metamask, com.trustwallet.app, com.okex.wallet,
   * com.binance.wallet, ...), or any reverse-DNS string for a generic "installed" wallet. */
  rdns: string;
  name: string;
  /** Injected-provider flags some SDKs check directly on `window.ethereum` (e.g. MetaMask's
   * own SDK looks for `isMetaMask`) in addition to EIP-6963 discovery. */
  injectedFlags?: Record<string, boolean>;
  accounts?: string[];
  /** Hex chain id, e.g. '0x1' for mainnet. */
  chainId?: string;
  /** Install as `window.ethereum` too (only one wallet per page should set this — mirrors a
   * single real extension being present). Wallet-list/EIP-6963 discovery works either way. */
  setAsWindowEthereum?: boolean;
}

/**
 * Injects a fake EIP-1193 provider before any page script runs, and announces it via EIP-6963
 * (`eip6963:announceProvider`) so AppKit's connector discovery — and MetaMask's own SDK, which
 * checks `window.ethereum.isMetaMask` — treat it exactly like an installed extension. No real
 * wallet, keys, or funds involved; the provider only ever returns canned responses.
 *
 * Scope: connect + read-only calls only (`eth_requestAccounts`, `eth_chainId`, `wallet_switchEthereumChain`).
 * Signing/sending methods intentionally reject, since tests must never sign or broadcast a real tx.
 */
export async function installMockEvmWallet(
  page: Page,
  options: MockEvmWalletOptions
): Promise<void> {
  const {
    rdns,
    name,
    injectedFlags = {},
    // Synthetic address (no private key, no real funds — used only as a display value). Must be
    // a valid 20-byte hex value: AppKit's wagmi/viem connector path validates via viem's
    // getAddress() and rejects malformed or incorrectly-checksummed strings.
    accounts = ["0x1111111111111111111111111111111111111111"],
    chainId = "0x1",
    setAsWindowEthereum = true,
  } = options;

  await page.addInitScript(
    ({ rdns, name, injectedFlags, accounts, chainId, setAsWindowEthereum }) => {
      let currentChainId = chainId;
      // Real wallets only return accounts from `eth_accounts` after the dapp has been
      // explicitly approved at least once — otherwise wagmi's injected connector eagerly
      // auto-reconnects on page load (since a non-empty `eth_accounts` looks like a prior
      // approval), skipping the connect-modal UI entirely before a test can drive it.
      let approved = false;
      const listeners: Record<string, Set<(...args: any[]) => void>> = {};

      const provider: any = {
        ...injectedFlags,
        isMockedWallet: true,
        request: async ({ method, params }: { method: string; params?: any[] }) => {
          switch (method) {
            case "eth_requestAccounts":
              // Real EIP-1193 providers emit 'connect' the moment a session is first
              // established — some connector implementations wait on that event rather
              // than (or in addition to) the request's own resolution.
              if (!approved) {
                approved = true;
                queueMicrotask(() =>
                  listeners["connect"]?.forEach((cb) => cb({ chainId: currentChainId }))
                );
              }

              return accounts;
            case "eth_accounts":
              return approved ? accounts : [];
            case "eth_chainId":
              return currentChainId;
            case "net_version":
              return String(parseInt(currentChainId, 16));
            case "wallet_switchEthereumChain": {
              const target = params?.[0]?.chainId;
              if (typeof target === "string") {
                currentChainId = target;
                listeners["chainChanged"]?.forEach((cb) => cb(currentChainId));
              }

              return null;
            }
            case "wallet_addEthereumChain":
              return null;
            case "wallet_getCapabilities":
              return {};
            case "wallet_requestPermissions":
              return [{ parentCapability: "eth_accounts", date: Date.now() }];
            case "wallet_revokePermissions":
              return null;
            default:
              // Deliberately unsupported: signing / sending methods (eth_sendTransaction,
              // eth_signTypedData_v4, personal_sign, ...). Tests must stop before these are
              // ever invoked — no real signature or broadcast should happen against a mock.
              throw new Error(`[mock-wallet] method not supported in E2E mock: ${method}`);
          }
        },
        on: (event: string, cb: (...args: any[]) => void) => {
          (listeners[event] ??= new Set()).add(cb);
        },
        removeListener: (event: string, cb: (...args: any[]) => void) => {
          listeners[event]?.delete(cb);
        },
      };

      if (setAsWindowEthereum) {
        (window as any).ethereum = provider;
      }

      const info = {
        // Must be a real UUID (v4, or the all-zero UUID) — MetaMask's own SDK validates this
        // with a regex when discovering an EIP-6963 provider and silently rejects anything else.
        uuid: crypto.randomUUID(),
        name,
        icon: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=",
        rdns,
      };

      const announce = () => {
        window.dispatchEvent(
          new CustomEvent("eip6963:announceProvider", {
            detail: Object.freeze({ info, provider }),
          })
        );
      };

      window.addEventListener("eip6963:requestProvider", announce);
      announce();

      // `@metamask/connect-multichain` (used for MetaMask's combined EVM+Solana session)
      // does NOT talk to the injected provider at all — it messages a real extension's
      // content script directly via `window.postMessage({ target: 'metamask-contentscript' })`
      // and waits up to 60s for a reply. There's no real content script here, so without this
      // handler every MetaMask connect attempt would hang for a full minute before falling
      // back to the standard `sdk.connect()` path (which DOES use the provider above). Reply
      // with an immediate RPC error so that fallback happens right away instead.
      if (injectedFlags?.isMetaMask) {
        window.addEventListener("message", (event: MessageEvent) => {
          const req = (event.data as any)?.data?.data;
          if (event.data?.target !== "metamask-contentscript" || !req || !("method" in req)) return;

          window.postMessage(
            {
              // Matches @metamask/multichain-api-client's windowPostMessageTransport exactly:
              // it only accepts a reply where target === 'metamask-inpage' AND
              // data.name === 'metamask-multichain-provider' (see its constants.mjs / connect()
              // listener) — confirmed by capturing the real outgoing request live, since this
              // wire format isn't documented anywhere.
              target: "metamask-inpage",
              data: {
                name: "metamask-multichain-provider",
                data: {
                  jsonrpc: "2.0",
                  id: req.id,
                  error: { code: -32601, message: "multichain not supported by E2E mock wallet" },
                },
              },
            },
            window.location.origin
          );
        });
      }
    },
    { rdns, name, injectedFlags, accounts, chainId, setAsWindowEthereum }
  );
}
