import { test, expect } from "@playwright/test";
import { installWallet, connectWallet, disconnectWallet, MOCKABLE_WALLETS } from "./utils/wallet";
import { mockWalletAssets } from "./utils/walletAssets";

/**
 * Regression for the prod bug: connect a Solana wallet (Phantom) → Disconnect → connect an EVM wallet
 * → Send on Ethereum FAILED, because an `eth_accounts` call was routed through the stale Solana
 * namespace ("JSON-RPC provider for solana:5eykt4… not found").
 *
 * What this covers: the APP-LEVEL sequence. After the Solana→disconnect→EVM transition, a Send must
 * take the EVM path — `WalletConnectService.sendToken` → `getProviderForChain` → the EVM provider —
 * and reach the signing step (`eth_accounts` via ethers' `getSigner()` succeeds, so the "Sending
 * transaction…" toast shows). The mock EVM provider then rejects the actual broadcast, which is the
 * intended stopping point (no real signature). If the namespace had leaked, `getSigner()`'s
 * `eth_accounts` would blow up BEFORE that toast and the Send would fail with a routing error.
 *
 * What this does NOT cover: the exact WalletConnect UniversalProvider internals. The headless mocks
 * connect via injected EIP-1193 / Wallet Standard, not a real WalletConnect relay session, so they
 * can't reproduce the UniversalProvider's first-namespace routing. That layer is proven directly in
 * `services/wallets/__tests__/WalletConnectService.providerRouting.test.ts`. Together they cover the
 * fix end to end: unit tests for the routing pin, this E2E for the connect/disconnect/send sequence.
 */

const PHANTOM = MOCKABLE_WALLETS.find((w) => w.title === "Phantom")!;
// Trust connects through AppKit's wallet button, so Fidge records it as a `WalletConnect` provider —
// which routes Send through WalletConnectService (unlike MetaMask, which has its own service). That's
// the service the bug lived in, so the EVM wallet here must be a WalletConnect-provider one.
const TRUST = MOCKABLE_WALLETS.find((w) => w.title === "Trust Wallet")!;

const RECIPIENT = "0x2222222222222222222222222222222222222222";

test.describe("Send after Solana → disconnect → EVM", () => {
  test("Send on Ethereum uses the EVM provider (no stale Solana namespace)", async ({ page }) => {
    // Surface the exact prod symptom if it ever recurs.
    const routingErrors: string[] = [];
    page.on("console", (msg) => {
      const text = msg.text();
      if (/JSON-RPC provider for solana|provider for solana:.*not found/i.test(text)) {
        routingErrors.push(text);
      }
    });

    // Both providers injected up front: Phantom (Solana, Wallet Standard) + Trust (EVM, EIP-1193).
    await installWallet(page, PHANTOM);
    await installWallet(page, TRUST);
    await mockWalletAssets(page);

    await page.goto("/send");

    // 1) Connect Solana (Phantom) first — this is what seeds the Solana namespace in prod.
    await connectWallet(page, PHANTOM);

    // 2) Disconnect it.
    await disconnectWallet(page);

    // 3) Connect an EVM wallet (Trust → WalletConnect provider).
    await connectWallet(page, TRUST);

    // 4) Fill the Send form for native ETH on Ethereum.
    await page.locator(".sel-token-btn-s button").first().click();
    await page.locator("#token-search").fill("ethereum");
    await page.locator("li.cm-asset-li:not(.animate-pulse)").first().click();

    await page.locator(".st-amount-inp").fill("1");
    await page.locator(".st-address-inp").fill(RECIPIENT);

    const sendButton = page.locator(".send-btn button").first();
    await expect(sendButton).toBeEnabled();
    await sendButton.click();

    // 5) The Send reached EVM signing: `eth_accounts` via getSigner() resolved on the EVM
    //    provider, so the "Sending transaction…" toast is shown (the mock then rejects the
    //    broadcast, which is fine). Under the bug, getSigner() would have thrown first.
    await expect(page.getByText(/Sending transaction|Transaction Failed/i).first()).toBeVisible({
      timeout: 15_000,
    });

    // 6) And crucially: the EVM call was never routed through the torn-down Solana namespace.
    expect(routingErrors, routingErrors.join("\n")).toHaveLength(0);
  });
});
