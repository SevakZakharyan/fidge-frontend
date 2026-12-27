# Fidge

A multichain DeFi interface for swapping and sending tokens across EVM networks, Solana and TON.

Fidge Network was a production application. The service has closed, and this repository keeps its original
frontend as an interactive portfolio demo. Wallets, prices, balances and transactions are simulated, so
nothing here needs a real wallet, a backend or an API key.

**Live demo:** [www.fidge.net](https://www.fidge.net)

![Swap page with a quote](docs/images/swap.png)

|                  Review before signing                  |                 Token picker                  |            Connected wallet             |
| :-----------------------------------------------------: | :-------------------------------------------: | :-------------------------------------: |
| ![Review dialog of a swap](docs/images/review-swap.png) | ![Token picker](docs/images/token-picker.png) | ![Wallet panel](docs/images/wallet.png) |

## Features

- Swaps within one network and across networks, with live quotes, slippage settings and a review step
- Sending tokens, with address checks for each type of network
- EVM, Solana and TON wallets behind one interface
- A status tracker that follows submitted swaps and survives a page reload
- A token picker with search, favorites, wallet balances and warnings for untrusted tokens
- A guided tour for first-time visitors
- Eight languages, light and dark themes, desktop and mobile layouts
- An MDX blog

## Tech stack

| Area           | Tools                                                                  |
| -------------- | ---------------------------------------------------------------------- |
| Framework      | Next.js 15 (App Router), React 19, TypeScript in strict mode           |
| State and data | Redux Toolkit, redux-persist, TanStack Query                           |
| Styling        | Tailwind CSS, CSS, Framer Motion, a few MUI components                 |
| Blockchain     | ethers, wagmi, Reown AppKit, MetaMask SDK, Solana web3.js, TON Connect |
| Translations   | next-intl                                                              |
| Tests          | Vitest, Testing Library, Playwright                                    |

## Getting started

Requires Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:4000](http://localhost:4000).

| Command                             | What it does                                        |
| ----------------------------------- | --------------------------------------------------- |
| `npm run build`                     | Builds the demo as static files in `out/`           |
| `npm test`                          | Runs the unit and component tests                   |
| `npm run typecheck`, `npm run lint` | Checks types and code style                         |
| `npm run format:check`              | Checks formatting                                   |
| `npm run test:e2e`                  | Runs the browser tests, see [`e2e/`](e2e/README.md) |

## Demo mode

Demo mode is on by default. It replaces the parts that would reach outside the browser and leaves the rest of
the application as it was:

- **Wallets.** `next.config.ts` swaps the wallet modules for the ones in [`demo/`](demo) at build time, so the
  wallet SDKs are not part of the demo bundle. The demo wallet cannot sign or send anything.
- **API.** `demo/api.ts` answers the backend's endpoints in the browser.
- **Prices.** `demo/quote.ts` calculates quotes from one table of fixed prices.
- **State.** Balances and activity are kept in `localStorage`. The demo badge has a reset button.

Settings are described in [`.env.example`](.env.example). With `NEXT_PUBLIC_DEMO_MODE=false` the original
application is built instead. It needs the backend, which is not part of this repository.

## Architecture

```
app/          Pages, and the components that belong to one page
components/   Shared components
hooks/        Wallet connection, quotes, swap tracking and other reusable behavior
redux/        Store and slices
services/     API requests and one wallet service per connector
utils/        Pure functions
shared/       Chain data and constants
demo/         Everything that demo mode adds
messages/     Translations
e2e/          Playwright tests for the original application
```

A swap goes through these steps:

1. `useSwapQuote` asks for a quote and refreshes it while the user looks at it.
2. `useConfirmSwap` picks the wallet service for the connected wallet.
3. The service requests the transaction, asks for a token approval or a permit when one is needed, and has the
   wallet sign.
4. The swap is added to the status tracker, which polls until it finishes.

## Technical decisions

**One wallet interface.** EVM, Solana and TON wallets connect, sign and fail in different ways.
`BaseWalletService` holds the steps they share, each connector only adds what differs, and components never talk
to a wallet SDK directly.

**Cross-chain swaps.** Depending on the source, a cross-chain swap is a signed order, a Solana transaction or a
single EVM transaction that wraps the native token first. The backend reports which one applies, and the wallet
service handles it. The interface shows success only after the order has been accepted.

**Replacing modules instead of adding conditions.** Checking for demo mode inside the wallet code would have
spread it everywhere and kept large SDKs in the bundle. Swapping whole modules at build time keeps the original
code readable and the demo small.

**Quotes that arrive late.** Quotes and token searches can come back in a different order than they were
requested. Outdated answers are dropped, so the screen always matches the current input.

## Notes

The names and logos of wallets, tokens and networks belong to their owners. They are used here only to identify
them. Inter and Roboto are licensed under the [SIL Open Font License](https://openfontlicense.org).
