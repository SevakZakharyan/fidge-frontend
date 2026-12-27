// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

const connection = vi.hoisted(() => ({ switchChainType: vi.fn(async () => true) }));
const session = vi.hoisted(() => ({ disconnectWallet: vi.fn() }));
const screenWidth = vi.hoisted(() => ({ value: 1400 }));

vi.mock("next-intl", () => ({
  useTranslations: (namespace?: string) => (key: string) =>
    namespace ? `${namespace}.${key}` : key,
}));
vi.mock("@/hooks/useWalletConnection", () => ({ default: () => connection }));
vi.mock("@/hooks/useWalletAssetsSync", () => ({ default: () => ({ isInitialLoading: false }) }));
vi.mock("@/hooks/useScreenWidth", () => ({ default: () => screenWidth.value }));
vi.mock("@/services/wallets/wallet-session", () => session);
vi.mock("@/components/header/WalletAssets", () => ({ default: () => <div>asset list</div> }));
vi.mock("@/components/header/WalletHistory", () => ({ default: () => <div>history list</div> }));

import ConnectedWallet from "@/components/header/ConnectedWallet";
import { addAccount, setBalance, setWalletAddress } from "@/redux/features/walletSlice";
import { makeStore } from "@/redux/store";

const EVM = "0x1234567890abcdef1234567890abcdef12345678";
const SOLANA = "So11111111111111111111111111111111111111112";

const openPanel = (width: number) => {
  screenWidth.value = width;
  const store = makeStore();
  store.dispatch(addAccount({ address: EVM, chainType: "evm", provider: "WalletConnect" }));
  store.dispatch(addAccount({ address: SOLANA, chainType: "solana", provider: "WalletConnect" }));
  store.dispatch(
    setWalletAddress({ walletAddress: EVM, provider: "WalletConnect", chainType: "evm" })
  );
  store.dispatch(setBalance("1,234.50"));
  render(
    <Provider store={store}>
      <ConnectedWallet walletAddress={EVM} buttonRef={createRef()} isCompact={false} />
    </Provider>
  );
  fireEvent.click(screen.getByRole("button", { name: /0x12345\.\.\.\.45678/ }));
};

describe("ConnectedWallet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows balance and accounts on desktop, and switches to another account", () => {
    openPanel(1400);

    expect(screen.getByText("$ 1,234.50")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Solana/ }));

    expect(connection.switchChainType).toHaveBeenCalledExactlyOnceWith("solana");
  });

  it("does nothing when the active account is chosen again", () => {
    openPanel(1400);

    fireEvent.click(screen.getByRole("button", { name: /^EVM/ }));

    expect(connection.switchChainType).not.toHaveBeenCalled();
  });

  it("switches between assets and history", async () => {
    openPanel(1400);
    expect(screen.getByText("asset list")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "History" }));

    await waitFor(() => expect(screen.getByText("history list")).toBeInTheDocument());
  });

  it("disconnects and closes the panel", async () => {
    openPanel(1400);

    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));

    expect(session.disconnectWallet).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByText("asset list")).not.toBeInTheDocument());
  });

  it("starts with collapsed sections on a phone and opens them on tap", () => {
    openPanel(390);
    expect(screen.queryByText("$ 1,234.50")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "wallet.overview" }));

    expect(screen.getByText("$ 1,234.50")).toBeInTheDocument();
  });
});
