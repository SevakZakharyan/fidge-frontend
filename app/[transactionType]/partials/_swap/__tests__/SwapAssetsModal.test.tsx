// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, act } from "@testing-library/react";
import { Provider } from "react-redux";

const toastError = vi.fn();
const toastSuccess = vi.fn();
vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));
vi.mock("@/utils/toast", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/toast")>()),
  toastError: (...a: unknown[]) => toastError(...a),
  toastSuccess: (...a: unknown[]) => toastSuccess(...a),
}));

// Stub the heavy AssetsModal: expose the token the test wants to "pick" via a button that calls the
// real `selectAsset` prop, so we drive SwapAssetsModal.applyAssetSelection directly.
const picked = vi.hoisted(() => ({ asset: null as unknown }));
vi.mock("@/app/[transactionType]/partials/AssetsModal", () => ({
  default: ({ selectAsset }: { selectAsset: (a: unknown) => void }) => (
    <button data-testid="pick" onClick={() => selectAsset(picked.asset)}>
      pick
    </button>
  ),
}));

import { makeStore } from "@/redux/store";
import { setChains } from "@/redux/features/chainsSlice";
import { setAsset } from "@/redux/features/tradeAssetsSlice";
import { SOLANA_CHAIN_ID } from "@/shared";
import SwapAssetsModal from "@/app/[transactionType]/partials/_swap/SwapAssetsModal";

const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const usdcEthereum = {
  id: "usdc",
  assetLocalId: "usdc",
  name: "USD Coin",
  logoSrc: "https://x/usdc.png",
  symbol: "USDC",
  platform: "ethereum",
  contractAddress: USDC,
  decimals: 6,
  isTrusted: true,
  verifiedContract: true,
};

/** Populate the chains slice the way the (now global) HeaderContainer effect does. */
function withChains(store: ReturnType<typeof makeStore>) {
  store.dispatch(
    setChains({
      ethereum: { name: "Ethereum", logoUrl: "", chainId: 1, chainLocalId: "ethereum" } as any,
    })
  );
}

function renderModal(seed: (s: ReturnType<typeof makeStore>) => void) {
  const store = makeStore();
  seed(store);
  const close = vi.fn();
  const utils = render(
    <Provider store={store}>
      <SwapAssetsModal assetKey="swapFrom" closeModalEvent={close} />
    </Provider>
  );

  return { store, close, ...utils };
}

describe("SwapAssetsModal — chain resolution (landing token-select crash regression)", () => {
  beforeEach(() => {
    picked.asset = usdcEthereum;
    toastError.mockReset();
  });

  it("REGRESSION: selecting an Ethereum token with the chains slice populated sets the pair (no crash)", () => {
    // Pre-fix, the landing page never populated `state.chains`, so this threw
    // "Platform ethereum is not supported". With the chains slice populated (as the now-global
    // HeaderContainer effect does), resolution succeeds and the pair is set.
    const { store, getByTestId, close } = renderModal(withChains);

    expect(() => act(() => getByTestId("pick").click())).not.toThrow();

    const from = store.getState().tradeAssets.swapFrom;
    expect(from.contractAddress).toBe(USDC);
    expect(from.chainId).toBe(1);
    expect(from.symbol).toBe("USDC");
    expect(toastError).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
  });

  it("resolves the destination side the same way (both pickers use one path)", () => {
    const store = makeStore();
    withChains(store);
    const close = vi.fn();
    const { getByTestId } = render(
      <Provider store={store}>
        <SwapAssetsModal assetKey="swapTo" closeModalEvent={close} />
      </Provider>
    );

    expect(() => act(() => getByTestId("pick").click())).not.toThrow();
    expect(store.getState().tradeAssets.swapTo.contractAddress).toBe(USDC);
  });
});

describe("SwapAssetsModal keeps both sides a valid pair", () => {
  const NATIVE_ETH = {
    logoUrl: "",
    symbol: "ETH",
    contractAddress: "native",
    chainId: 1,
    amount: "5",
    isTrusted: true,
  };

  beforeEach(() => {
    picked.asset = usdcEthereum;
  });

  it("swaps the sides when the token of the other side is picked", () => {
    const { store, getByTestId } = renderModal((seededStore) => {
      withChains(seededStore);
      seededStore.dispatch(setAsset({ ...NATIVE_ETH, tabName: "swapFrom" }));
      seededStore.dispatch(
        setAsset({ ...NATIVE_ETH, tabName: "swapTo", symbol: "USDC", contractAddress: USDC })
      );
    });

    act(() => getByTestId("pick").click());

    const { swapFrom, swapTo } = store.getState().tradeAssets;
    expect(swapFrom.contractAddress).toBe(USDC);
    expect(swapTo).toMatchObject({ contractAddress: "native", amount: "" });
  });

  it("clears a destination that the new source cannot reach", () => {
    const { store, getByTestId } = renderModal((seededStore) => {
      withChains(seededStore);
      seededStore.dispatch(
        setAsset({ ...NATIVE_ETH, tabName: "swapTo", chainId: SOLANA_CHAIN_ID })
      );
    });

    act(() => getByTestId("pick").click());

    expect(store.getState().tradeAssets.swapTo.contractAddress).toBeNull();
  });

  it("asks before selecting a token outside the catalog", () => {
    picked.asset = { ...usdcEthereum, isTrusted: false };
    const { store, getByTestId, getByText } = renderModal(withChains);

    act(() => getByTestId("pick").click());
    expect(store.getState().tradeAssets.swapFrom.contractAddress).toBeNull();

    act(() => getByText("untrustedTokenContinue").click());
    expect(store.getState().tradeAssets.swapFrom).toMatchObject({
      contractAddress: USDC,
      isTrusted: false,
    });
  });
});
