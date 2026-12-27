// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";

vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));
vi.mock("next/image", () => ({
  default: (p: Record<string, unknown>) => React.createElement("img", p),
}));

const history = vi.hoisted(() => ({ items: [] as unknown[] }));
vi.mock("@/services/api/walletHistory", () => ({
  fetchWalletHistory: async () => history.items,
}));

import { makeStore } from "@/redux/store";
import { setChains } from "@/redux/features/chainsSlice";
import { setWalletAddress } from "@/redux/features/walletSlice";
import WalletHistory from "@/components/header/WalletHistory";

const chain = (name: string, chainLocalId: string, chainId: number) => ({
  name,
  logoUrl: `https://x/${chainLocalId}.svg`,
  chainId,
  chainLocalId,
});

function renderHistory(items: unknown[]) {
  history.items = items;
  const store = makeStore();
  store.dispatch(
    setChains({
      ethereum: chain("Ethereum", "ethereum", 1) as any,

      solana: chain("Solana", "solana", 501) as any,
    })
  );
  store.dispatch(
    setWalletAddress({ walletAddress: "0xUSER", provider: "MetaMask", chainType: "evm" })
  );

  return render(
    <Provider store={store}>
      <WalletHistory />
    </Provider>
  );
}

const swapRow = (over: Record<string, unknown> = {}) => ({
  category: "swap",
  hash: "0xswap1",
  chainLocalId: "ethereum",
  blockTimestamp: "2024-01-01T00:00:00Z",
  transactionFee: "0.001",
  swap: {
    sent: { token_symbol: "ETH", value_formatted: "1", address: null },
    received: {
      token_symbol: "USDC",
      token_logo: "https://x/usdc.png",
      value_formatted: "3000",
      address: "0xusdc",
    },
  },
  ...over,
});

const nativeRow = (over: Record<string, unknown> = {}) => ({
  hash: "0xnative1",
  chainLocalId: "solana",
  blockTimestamp: "2024-01-02T00:00:00Z",
  transactionFee: "0.00001",
  nativeTransfers: [
    { token_symbol: "SOL", token_logo: "", value_formatted: "2.5", direction: "receive" },
  ],
  ...over,
});

describe("WalletHistory rendering", () => {
  it("renders a swap row with both legs (native ETH leg + USDC), Solana + EVM", async () => {
    renderHistory([swapRow()]);
    expect(await screen.findByText("Swapped")).toBeInTheDocument();
    // "1 ETH → 3,000 USDC" — symbols uppercased, native ETH leg has no crash.
    expect(screen.getByText(/1\s*ETH/)).toBeInTheDocument();
    expect(screen.getByText(/3,000\s*USDC/)).toBeInTheDocument();
  });

  it("REGRESSION: an unknown-mint leg falls back to a shortened address, not a blank/crash", async () => {
    const unknownMint = "So11111111111111111111111111111111111111112";
    renderHistory([
      swapRow({
        hash: "0xswap2",
        chainLocalId: "solana",
        swap: {
          sent: { token_symbol: "SOL", value_formatted: "5", address: null },
          received: { token_symbol: null, value_formatted: "10", address: unknownMint },
        },
      }),
    ]);
    // legLabel: "So11…1112"
    expect(await screen.findByText(/So11…1112/)).toBeInTheDocument();
  });

  it('REGRESSION: a native RECEIVE transfer shows "Received" + the native symbol', async () => {
    renderHistory([
      nativeRow({
        nativeTransfers: [{ token_symbol: "SOL", value_formatted: "2.5", direction: "receive" }],
      }),
    ]);
    expect(await screen.findByText("Received")).toBeInTheDocument();
    expect(screen.getByText(/2\.5\s*SOL/)).toBeInTheDocument();
  });

  it('a native SEND transfer shows "Sent" + the native symbol', async () => {
    renderHistory([
      nativeRow({
        hash: "0xnative2",
        chainLocalId: "ethereum",
        nativeTransfers: [{ token_symbol: "ETH", value_formatted: "0.5", direction: "send" }],
      }),
    ]);
    expect(await screen.findByText("Sent")).toBeInTheDocument();
    expect(screen.getByText(/0\.5\s*ETH/)).toBeInTheDocument();
  });

  it("REGRESSION: a swap on a chain missing from the loaded chains map does not crash (chain-meta guard)", async () => {
    // Pre-fix, the swap-row network chip read chains[chainLocalId].name unguarded and threw
    // "Cannot read properties of undefined (reading 'name')" — the native path was guarded, this
    // one was not. The row must still render its swap details, just without the network chip.
    renderHistory([swapRow({ hash: "0xswap3", chainLocalId: "linea-not-loaded" })]);
    expect(await screen.findByText("Swapped")).toBeInTheDocument();
    expect(screen.getByText(/1\s*ETH/)).toBeInTheDocument();
  });

  it("renders an ERC-20 receive row with the token symbol uppercased", async () => {
    renderHistory([
      {
        hash: "0xerc1",
        chainLocalId: "ethereum",
        category: "token receive",
        blockTimestamp: "2024-01-03T00:00:00Z",
        transactionFee: "0.002",
        erc20Transfers: [
          { token_symbol: "usdc", token_logo: "https://x/usdc.png", value_formatted: "100" },
        ],
      },
    ]);
    expect(await screen.findByText("Received")).toBeInTheDocument();
    expect(screen.getByText(/100\s*USDC/)).toBeInTheDocument();
  });
});
