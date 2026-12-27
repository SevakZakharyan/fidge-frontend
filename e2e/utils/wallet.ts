import { Page, expect } from "@playwright/test";
import { installMockEvmWallet, MockEvmWalletOptions } from "../fixtures/mockEvmWallet";
import { installMockSolanaWallet, MockSolanaWalletOptions } from "../fixtures/mockSolanaWallet";
import { dismissOnboardingOverlays } from "./onboarding";

export type WalletKind = "evm" | "solana";

export interface MockableWallet {
  /** Text of the wallet's row in the Fidge connect modal (matched exactly). */
  title: string;
  kind: WalletKind;
  evm?: MockEvmWalletOptions;
  solana?: MockSolanaWalletOptions;
}

/**
 * The wallets Fidge supports that can be FULLY mocked with an injected EIP-1193 provider (EVM,
 * discovered via EIP-6963 by the matching `rdns`) or an injected Solana Wallet Standard wallet.
 * Coinbase (its own SDK popup), WalletConnect (QR / relay), Ledger (hardware) and TON (TonConnect
 * bridge) can't be exercised headless without the real product and are flagged as follow-ups.
 *
 * `rdns` values are the ones AppKit's wallet registry reports for these named wallets, so its
 * wallet-button connector treats each mock as the corresponding installed extension.
 */
export const MOCKABLE_WALLETS: MockableWallet[] = [
  {
    title: "MetaMask",
    kind: "evm",
    evm: { rdns: "io.metamask", name: "MetaMask", injectedFlags: { isMetaMask: true } },
  },
  {
    title: "Trust Wallet",
    kind: "evm",
    evm: {
      rdns: "com.trustwallet.app",
      name: "Trust Wallet",
      injectedFlags: { isTrust: true, isTrustWallet: true },
    },
  },
  {
    title: "OKX Wallet",
    kind: "evm",
    evm: {
      rdns: "com.okex.wallet",
      name: "OKX Wallet",
      injectedFlags: { isOkxWallet: true, isOKExWallet: true },
    },
  },
  {
    title: "Binance Wallet",
    kind: "evm",
    evm: {
      rdns: "com.binance.wallet",
      name: "Binance Wallet",
      injectedFlags: { isBinance: true },
    },
  },
  {
    title: "Phantom",
    kind: "solana",
    solana: { name: "Phantom" },
  },
  {
    title: "Solflare",
    kind: "solana",
    solana: { name: "Solflare" },
  },
];

/** Injects the wallet's provider BEFORE any page navigation (must precede `page.goto`). */
export async function installWallet(page: Page, wallet: MockableWallet): Promise<void> {
  if (wallet.kind === "evm" && wallet.evm) {
    await installMockEvmWallet(page, wallet.evm);
  } else if (wallet.kind === "solana" && wallet.solana) {
    await installMockSolanaWallet(page, wallet.solana);
  }
}

/**
 * Opens the connect-wallet modal and selects a wallet by its row title. There are two connect
 * entry points (header + the in-form action button); either opens the same wallet list.
 */
export async function openConnectAndSelect(page: Page, walletTitle: string): Promise<void> {
  const connectTrigger = page
    .getByRole("button", { name: /connect wallet|connect a wallet/i })
    .first();
  await connectTrigger.click();

  // Rows are plain clickable <div>s with a title label, not semantic buttons — match by text.
  await page.getByText(walletTitle, { exact: true }).first().click();
}

/**
 * Asserts the wallet connected. The wallet avatar (`img[alt="User wallet"]`) is the one signal that
 * renders in every viewport and only after connecting — the compact mobile header shows just that
 * icon with no address text, and wallet NAMES leak into unrelated UI (app-download bar) so matching
 * on the address fragment there is unreliable. Since only mock providers are ever injected, the
 * avatar appearing is proof our mock connected.
 */
export async function expectWalletConnected(page: Page, timeout = 20_000): Promise<void> {
  await expect(page.locator('img[alt="User wallet"]').first()).toBeVisible({ timeout });
}

/** Full connect flow: dismiss onboarding, open modal, pick the wallet, wait for the connected state. */
export async function connectWallet(page: Page, wallet: MockableWallet): Promise<void> {
  await dismissOnboardingOverlays(page);
  await openConnectAndSelect(page, wallet.title);
  await expectWalletConnected(page);
}

/**
 * Disconnects the currently-connected wallet. First exercises the app's real Disconnect handler
 * (open the connected-wallet popover → click Disconnect; the mobile sheet nests it under a collapsed
 * "Quick actions" section, so expand that when present).
 *
 * Then performs a harness reset. Unlike a real wallet — which a user can revoke so it stays gone — the
 * injected mock provider is ALWAYS present, so AppKit eagerly re-establishes the session it just tore
 * down and the account reappears. Clearing persisted connection state and reloading lands the app in a
 * genuine disconnected state, which is what the subsequent connect-a-different-wallet step needs. (This
 * is the same class of mock limitation already documented for full WalletConnect sessions in the
 * e2e README.) Resolves once the wallet avatar is gone.
 */
export async function disconnectWallet(page: Page, timeout = 20_000): Promise<void> {
  await page
    .locator("button", { has: page.locator('img[alt="User wallet"]') })
    .first()
    .click();

  const quickActions = page.getByRole("button", { name: /quick actions/i });
  if (await quickActions.count()) {
    await quickActions
      .first()
      .click()
      .catch(() => {});
  }

  await page.getByRole("button", { name: "Disconnect" }).first().click();

  // AppKit tears the session down ASYNCHRONOUSLY and keeps persisting connection state
  // (@appkit/connected_namespaces, redux-persist) while it does — a single point-in-time
  // localStorage.clear() loses that race ~25% of the time (a teardown write lands after the
  // clear, the reload rehydrates a "connected" state, and the ever-present mock reconnects).
  // Clear repeatedly until the writes have demonstrably stopped, then reload.
  await page.evaluate(async () => {
    for (let i = 0; i < 15; i++) {
      localStorage.clear();
      await new Promise((resolve) => setTimeout(resolve, 100));
      if (localStorage.length === 0) break;
    }
    localStorage.clear();
  });
  await page.reload();

  await expect(page.locator('img[alt="User wallet"]').first()).toBeHidden({ timeout });
}
