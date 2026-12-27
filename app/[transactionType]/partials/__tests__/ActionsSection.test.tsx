// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";

vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));

// Control the balance verdict per test.
const validation = vi.hoisted(() => ({
  balanceExceeded: false,
  insufficientGas: false,
  isLoading: false,
}));
vi.mock("@/hooks/useBalanceValidation", () => ({ useBalanceValidation: () => validation }));
// Stub the two terminal buttons so we assert only ActionsSection's branching.
vi.mock("@/app/[transactionType]/partials/ConnectWalletBtn", () => ({
  default: () => <div data-testid="connect" />,
}));
vi.mock("@/app/[transactionType]/partials/_swap/SwapBtn", () => ({
  default: () => <div data-testid="swapbtn" />,
}));

import { makeStore } from "@/redux/store";
import { setWalletAddress } from "@/redux/features/walletSlice";
import { setAsset } from "@/redux/features/tradeAssetsSlice";
import ActionsSection from "@/app/[transactionType]/partials/ActionsSection";

function renderSection(opts: { connected?: boolean; symbol?: string | null } = {}) {
  const store = makeStore();
  if (opts.connected)
    store.dispatch(
      setWalletAddress({ walletAddress: "0xU", provider: "MetaMask", chainType: "evm" })
    );
  const symbol = "symbol" in opts ? (opts.symbol ?? null) : "USDC";
  store.dispatch(
    setAsset({
      tabName: "swapFrom",
      logoUrl: null,
      symbol,
      contractAddress: "0xusdc",
      chainId: 1,
      amount: "1",
    })
  );

  return render(
    <Provider store={store}>
      <ActionsSection />
    </Provider>
  );
}

describe("ActionsSection state machine", () => {
  beforeEach(() => {
    validation.balanceExceeded = false;
    validation.insufficientGas = false;
  });

  it("shows Connect when no wallet is connected", () => {
    renderSection({ connected: false });
    expect(screen.getByTestId("connect")).toBeInTheDocument();
    expect(screen.queryByTestId("swapbtn")).toBeNull();
  });

  it("shows the Swap button when connected with a valid, affordable pair", () => {
    renderSection({ connected: true });
    expect(screen.getByTestId("swapbtn")).toBeInTheDocument();
    expect(screen.queryByTestId("connect")).toBeNull();
  });

  it('shows "Insufficient <symbol> balance" when the balance is exceeded', () => {
    validation.balanceExceeded = true;
    renderSection({ connected: true, symbol: "USDC" });
    expect(screen.getByRole("button")).toHaveTextContent(/insufficient/i);
    expect(screen.getByRole("button")).toHaveTextContent("USDC");
    expect(screen.queryByTestId("swapbtn")).toBeNull();
  });

  it('shows "Insufficient GAS" when gas is insufficient', () => {
    validation.insufficientGas = true;
    renderSection({ connected: true, symbol: "USDC" });
    expect(screen.getByRole("button")).toHaveTextContent(/insufficient/i);
    expect(screen.getByRole("button")).toHaveTextContent("GAS");
  });

  it("balance-exceeded takes precedence over insufficient-gas", () => {
    validation.balanceExceeded = true;
    validation.insufficientGas = true;
    renderSection({ connected: true, symbol: "USDC" });
    // The balance message wins (checked first); GAS message is not shown.
    expect(screen.getByRole("button")).toHaveTextContent("USDC");
    expect(screen.getByRole("button")).not.toHaveTextContent("GAS");
  });

  it("falls through to the Swap button when a balance issue has no symbol yet", () => {
    // symbol null -> the "Insufficient <symbol>" guards are skipped, so the Swap button renders.
    validation.balanceExceeded = true;
    renderSection({ connected: true, symbol: null });
    expect(screen.getByTestId("swapbtn")).toBeInTheDocument();
  });
});
