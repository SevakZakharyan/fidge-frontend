// @vitest-environment jsdom
import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import useWalletAssetsSync from "@/hooks/useWalletAssetsSync";
import walletReducer, { setWalletAddress } from "@/redux/features/walletSlice";

const connection = (walletAddress: string) =>
  setWalletAddress({ walletAddress, provider: "MetaMask", chainType: "evm" });

const renderSync = () => {
  const store = configureStore({ reducer: { wallet: walletReducer } });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </Provider>
  );
  store.dispatch(connection("0xfirst"));
  renderHook(() => useWalletAssetsSync(), { wrapper });

  return store;
};

describe("useWalletAssetsSync", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads the balance and tokens of the connected wallet", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ totalUsdAmount: 12.5, walletTokens: [{ symbol: "ETH" }] }),
      }))
    );
    const store = renderSync();

    await waitFor(() => expect(store.getState().wallet.walletAssets).toEqual([{ symbol: "ETH" }]));
    expect(store.getState().wallet.balance).toBe("12.5");
  });

  it("clears the previous account when the next one fails to load", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => ({
        ok: url.endsWith("0xfirst"),
        json: async () => ({ totalUsdAmount: 12.5, walletTokens: [{ symbol: "ETH" }] }),
      }))
    );
    const store = renderSync();
    await waitFor(() => expect(store.getState().wallet.walletAssets).toHaveLength(1));

    act(() => {
      store.dispatch(connection("0xsecond"));
    });

    await waitFor(() => expect(store.getState().wallet.walletAssets).toEqual([]));
    expect(store.getState().wallet.balance).toBe("0.00");
  });
});
