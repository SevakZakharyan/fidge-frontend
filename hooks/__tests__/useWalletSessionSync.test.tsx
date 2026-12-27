// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface AppKitSession {
  evmAddress?: string;
  solanaAddress?: string;
  activeChain?: string;
  status: string;
  open: boolean;
}

const appKit = vi.hoisted(() => ({ session: {} as Record<string, unknown> }));
const teardown = vi.hoisted(() => vi.fn(async () => {}));

vi.mock("next-intl", () => {
  const translate = (key: string) => key;

  return { useTranslations: () => translate };
});
vi.mock("@reown/appkit/react", () => ({
  useAppKitAccount: ({ namespace }: { namespace?: string } = {}) => {
    const { evmAddress, solanaAddress, status } = appKit.session as unknown as AppKitSession;
    const addresses: Record<string, string | undefined> = {
      eip155: evmAddress,
      solana: solanaAddress,
    };
    const address = namespace ? addresses[namespace] : (evmAddress ?? solanaAddress);

    return { address, isConnected: Boolean(address), status };
  },
  useAppKitState: () => appKit.session,
}));
vi.mock("@/services/wallets/MetaMaskService", () => ({
  default: { getInstance: () => ({ sdk: null, resetConnection: vi.fn() }) },
}));
vi.mock("@/services/wallets/TonWalletService", () => ({
  default: { getInstance: () => ({ disconnect: async () => {} }) },
}));
vi.mock("@/services/wallets/WalletConnectService", () => ({
  default: { getInstance: () => ({ sdk: null }) },
}));
vi.mock("@/utils/wagmi-connections", () => ({ teardownWalletConnectAndWagmi: teardown }));
vi.mock("@/utils/toast", () => ({ toastError: vi.fn() }));

import { useWalletSessionSync } from "@/hooks/useWalletSessionSync";
import { setWalletAddress } from "@/redux/features/walletSlice";
import { makeStore } from "@/redux/store";
import { clearUserDisconnect } from "@/services/wallets/user-disconnect-intent";
import { disconnectWallet } from "@/services/wallets/wallet-session";
import { toastError } from "@/utils/toast";

const EVM = "0xEvmAddress";
const SOLANA = "SolanaAddress";

const renderSync = (session: Partial<AppKitSession>) => {
  const store = makeStore();
  const update = (changes: Partial<AppKitSession>) => {
    appKit.session = { ...appKit.session, ...changes };
  };
  appKit.session = { status: "disconnected", open: false };
  update(session);

  const { rerender } = renderHook(() => useWalletSessionSync(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>{children}</Provider>
    ),
  });

  return {
    store,
    wallet: () => store.getState().wallet,
    change: (changes: Partial<AppKitSession>) => {
      update(changes);
      rerender();
    },
    wait: (milliseconds: number) => act(() => vi.advanceTimersByTimeAsync(milliseconds)),
  };
};

describe("useWalletSessionSync", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    clearUserDisconnect();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("registers both accounts and selects the one on the active chain", () => {
    const { wallet } = renderSync({
      evmAddress: EVM,
      solanaAddress: SOLANA,
      activeChain: "solana",
      status: "connected",
    });

    expect(wallet().accounts.map(({ chainType }) => chainType)).toEqual(["evm", "solana"]);
    expect(wallet()).toMatchObject({
      walletAddress: SOLANA,
      activeChainType: "solana",
      provider: "WalletConnect",
    });
  });

  it("selects the only account when the active chain has none", () => {
    const { wallet } = renderSync({ evmAddress: EVM, activeChain: "solana", status: "connected" });

    expect(wallet()).toMatchObject({ walletAddress: EVM, activeChainType: "evm" });
  });

  it("selects nothing until the active chain is known", () => {
    const { wallet, change } = renderSync({ evmAddress: EVM, status: "reconnecting" });
    expect(wallet().walletAddress).toBe("");

    change({ activeChain: "eip155" });

    expect(wallet().walletAddress).toBe(EVM);
  });

  it("leaves a MetaMask session alone", () => {
    const { store, wallet, change } = renderSync({});
    act(() => {
      store.dispatch(
        setWalletAddress({ walletAddress: "0xMetaMask", provider: "MetaMask", chainType: "evm" })
      );
    });

    change({ evmAddress: EVM, activeChain: "eip155", status: "connected" });

    expect(wallet()).toMatchObject({ walletAddress: "0xMetaMask", provider: "MetaMask" });
  });

  it("does not restore a wallet while the user's own disconnect is still closing it", () => {
    const { store, wallet, change } = renderSync({
      evmAddress: EVM,
      activeChain: "eip155",
      status: "connected",
    });

    act(() => disconnectWallet(store));
    change({ activeChain: "solana" });

    expect(wallet()).toMatchObject({ walletAddress: "", provider: null, accounts: [] });
  });

  it("follows a disconnect made in the wallet app", async () => {
    const { wallet, change, wait } = renderSync({
      evmAddress: EVM,
      activeChain: "eip155",
      status: "connected",
    });
    await wait(1000);

    change({ evmAddress: undefined, status: "disconnected" });

    expect(wallet().walletAddress).toBe("");
  });

  it("keeps the wallet when AppKit briefly reports a disconnect during a page load", async () => {
    const { wallet, change, wait } = renderSync({
      evmAddress: EVM,
      activeChain: "eip155",
      status: "connected",
    });
    await wait(500);

    change({ evmAddress: undefined, status: "disconnected" });

    expect(wallet().walletAddress).toBe(EVM);
  });

  it("reports an attempt that ends without a wallet, and closes its session", async () => {
    const { change, wait } = renderSync({ open: true });
    change({ status: "connecting" });
    change({ status: "disconnected", open: false });
    await wait(1200);

    expect(teardown).toHaveBeenCalledOnce();
    expect(toastError).toHaveBeenCalledExactlyOnceWith("wallet.connect.couldNotConnect");
  });

  it("stays quiet when the picker is closed without choosing a wallet", async () => {
    const { change, wait } = renderSync({ open: true });
    change({ open: false });
    await wait(1200);

    expect(toastError).not.toHaveBeenCalled();
  });
});
