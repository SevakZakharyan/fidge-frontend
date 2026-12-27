import { test, expect, Page } from "@playwright/test";
import { installWallet, connectWallet, MOCKABLE_WALLETS } from "./utils/wallet";
import { mockWalletAssets } from "./utils/walletAssets";

/**
 * Regression for the stale-wallet-coexistence bug: connect MetaMask (EVM) → Disconnect → connect
 * Phantom (Solana) used to end with BOTH wallets shown — the MetaMask EVM address next to the
 * Phantom Solana address.
 *
 * Two cooperating defects produced it:
 * 1. Disconnect only tore down AppKit for `provider === 'WalletConnect'`, but AppKit's wagmi
 *    adapter tracks the injected extension independently (EIP-6963), so a live eip155 connection
 *    survived a MetaMask-session disconnect.
 * 2. The account-reflection effect (useWalletConnection) "recovers" Redux state from any live
 *    AppKit connection the moment `provider` clears — it resurrected the just-disconnected
 *    address (relabeled 'WalletConnect'), and connecting Phantom then MERGED its Solana account
 *    next to the stale EVM one (accounts dedupe by chainType only).
 *
 * These tests assert the RESULTING account state after the sequence — not merely that disconnect
 * was invoked. A plain UI disconnect must actually stick (no harness storage nuke here: that
 * would mask defect 1), and after connecting the second wallet exactly ONE wallet session's
 * accounts may remain.
 */

const METAMASK = MOCKABLE_WALLETS.find((w) => w.title === "MetaMask")!;
const PHANTOM = MOCKABLE_WALLETS.find((w) => w.title === "Phantom")!;

interface PersistedWalletState {
  walletAddress: string;
  provider: string | null;
  activeChainType: string;
  accounts: Array<{ address: string; chainType: string; provider: string }>;
}

/** Reads the redux-persisted wallet slice — the app's actual account state, not a UI proxy. */
async function readPersistedWalletState(page: Page): Promise<PersistedWalletState | null> {
  return page.evaluate(() => {
    const raw = localStorage.getItem("persist:root");
    if (!raw) return null;
    const wallet = JSON.parse(JSON.parse(raw).wallet ?? "null");
    if (!wallet) return null;

    return {
      walletAddress: wallet.walletAddress,
      provider: wallet.provider,
      activeChainType: wallet.activeChainType,
      accounts: wallet.accounts ?? [],
    };
  });
}

/**
 * Plain UI disconnect — deliberately NOT utils/wallet.ts's disconnectWallet, whose localStorage
 * nuke + reload exists for full WalletConnect-session mocks and would hide exactly the stale-state
 * defects this spec guards. The mobile sheet nests Disconnect under a collapsed "Quick actions".
 */
async function clickDisconnect(page: Page): Promise<void> {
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
}

test.describe("Wallet switching replaces state", () => {
  test("MetaMask → disconnect → Phantom: only the Phantom session remains", async ({ page }) => {
    await installWallet(page, METAMASK);
    await installWallet(page, PHANTOM);
    await mockWalletAssets(page);

    await page.goto("/swap");
    await connectWallet(page, METAMASK);

    // Sanity: MetaMask is the connected session.
    await expect
      .poll(async () => (await readPersistedWalletState(page))?.provider, { timeout: 10_000 })
      .toBe("MetaMask");

    // A plain UI disconnect must actually stick: the avatar goes AND STAYS gone (no
    // resurrection while AppKit tears down asynchronously), and the persisted state clears.
    await clickDisconnect(page);
    await expect(page.locator('img[alt="User wallet"]').first()).toBeHidden({ timeout: 15_000 });
    await page.waitForTimeout(2_000); // resurrection window — the old bug re-added it here
    await expect(page.locator('img[alt="User wallet"]').first()).toBeHidden();

    const afterDisconnect = await readPersistedWalletState(page);
    expect(afterDisconnect?.walletAddress).toBe("");
    expect(afterDisconnect?.accounts).toEqual([]);

    // Connect Phantom (Solana). Give the background multichain attach time to settle too.
    await page
      .getByRole("button", { name: /connect wallet|connect a wallet/i })
      .first()
      .click();
    await page.getByText(PHANTOM.title, { exact: true }).first().click();
    await expect(page.locator('img[alt="User wallet"]').first()).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(3_000);

    // THE regression assertion: no MetaMask leftovers — every account belongs to the Phantom
    // (WalletConnect) session, none carries the MetaMask address or provider.
    const finalState = await readPersistedWalletState(page);
    expect(finalState?.accounts.length).toBeGreaterThanOrEqual(1);
    for (const account of finalState?.accounts ?? []) {
      expect(account.provider).toBe("WalletConnect");
      expect(account.address).not.toMatch(/^0x1111/);
    }
    expect(finalState?.walletAddress).not.toMatch(/^0x1111/);
    expect(finalState?.activeChainType).toBe("solana");

    // And the UI agrees: the wallet popover shows no EVM account row.
    await page
      .locator("button", { has: page.locator('img[alt="User wallet"]') })
      .first()
      .click();
    await expect(page.getByText("EVM", { exact: true })).toHaveCount(0);
  });
});
