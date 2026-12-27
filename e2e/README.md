# E2E tests (Playwright)

End-to-end tests for the Fidge swap app, driven with **mocked, injected wallet providers** — no real
extensions, private keys, funds, signatures, or broadcasts. Every test stops before anything is signed.

These specs mock the network and wallet providers around the **original** app, so run the dev server with
`NEXT_PUBLIC_DEMO_MODE=false`.

The original app needs its backend to render the swap page, and a real `NEXT_PUBLIC_PROJECT_ID` for every wallet
except MetaMask, because Reown AppKit loads its wallet list with it.

## Running

```bash
# Against the local dev server (start `npm run dev` on :4000 first, or let Playwright boot it)
NEXT_PUBLIC_DEMO_MODE=false npm run test:e2e

# A single flow / project
NEXT_PUBLIC_DEMO_MODE=false npx playwright test wallet-connect --project=desktop
```

- **Base URL** — `E2E_BASE_URL`, defaults to `http://localhost:4000`. Playwright reuses or boots the dev server
  for localhost, and starts nothing for any other address.
- **Projects** — `desktop` (Desktop Chrome) and `mobile` (a 390px viewport). See the note in
  `playwright.config.ts`: the mobile project keeps a desktop UA + fine pointer so the injected wallet
  mocks stay usable while still exercising the width-driven mobile layout.

## What's covered

| Spec                           | Flow                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `wallet-connect.spec.ts`       | Connect each mockable wallet (MetaMask, Trust, OKX, Binance, Phantom, Solflare)                                    |
| `images-after-connect.spec.ts` | No broken/fallback icons after connect (swap UI, selected known tokens, wallet panel)                              |
| `swap-flow.spec.ts`            | ETH→USDC through the UI up to — but not through — the Review/Confirm step; no malicious-dApp warning; values shown |
| `homepage.spec.ts`             | Homepage renders with no broken/fallback images                                                                    |

Mocks: `fixtures/mockEvmWallet.ts` (EIP-1193 + EIP-6963), `fixtures/mockSolanaWallet.ts` (Wallet
Standard), `utils/walletAssets.ts` (funded portfolio via `/wallet/assets`), `utils/swap.ts`
(`mockSwapQuote` for `/transaction/quote-swap`). The quote/assets APIs are mocked because the live
quote upstream isn't reachable from a hermetic run and a funded sell token is required to reach the
Swap button (an unfunded wallet trips the "Insufficient balance" guard).

## Known follow-ups (not feasible in pure headless automation)

- **Coinbase, WalletConnect, Ledger, TON (Tonkeeper)** — SDK popups / QR-relay / hardware / TonConnect
  bridge; need the real product. Candidates for **Synpress** (real MetaMask/Phantom extension driving).
- **Real mobile UA + touch** — routes MetaMask off and Phantom/Solflare through native universal-link
  hand-offs to their in-app browsers; only reproducible on real devices or with the real extensions.
- **The Phantom/Blowfish "malicious dApp" warning** — rendered by the wallet extension, not the app, so
  it can't be asserted against a mock. The app-side check here is only that Fidge itself shows no such
  warning for a normal swap.
