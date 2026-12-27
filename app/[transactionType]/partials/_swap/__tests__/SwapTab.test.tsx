// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findAssetByContract, makeQuote, toastInfo } = vi.hoisted(() => ({
  findAssetByContract: vi.fn(),
  makeQuote: vi.fn(),
  toastInfo: vi.fn(),
}));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("react-toastify", () => ({ toast: { info: toastInfo } }));
vi.mock("@/services/api/assets", () => ({ findAssetByContract }));
vi.mock("@/hooks/useSwapQuote", () => ({ useSwapQuote: () => makeQuote }));
vi.mock("@/components/tabs/TradingTab", () => ({ default: () => null }));
vi.mock("@/components/guide/SwapGuide", () => ({ default: () => null }));
vi.mock("@/app/[transactionType]/partials/ActionsSection", () => ({ default: () => null }));
vi.mock("@/app/[transactionType]/partials/ReverseAssetsBtn", () => ({ default: () => null }));

import SwapTab from "@/app/[transactionType]/partials/_swap/SwapTab";
import { type AssetPayload, setAmount, setAsset } from "@/redux/features/tradeAssetsSlice";
import {
  setCrossChainReceiverAddress,
  setNativeUnsupportedRoute,
} from "@/redux/features/tradeSwapSettingsSlice";
import { makeStore } from "@/redux/store";
import { SOLANA_CHAIN_ID, TON_CHAIN_ID } from "@/shared";

const ETHEREUM = 1;
const POLYGON = 137;
const FANTOM = 250;
const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const WETH = "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2";

const asset = (overrides: Partial<AssetPayload>): AssetPayload => ({
  tabName: "swapFrom",
  logoUrl: null,
  symbol: "ETH",
  contractAddress: "native",
  chainId: ETHEREUM,
  amount: "",
  ...overrides,
});

const usdc = (overrides: Partial<AssetPayload> = {}) =>
  asset({ tabName: "swapTo", symbol: "USDC", contractAddress: USDC, ...overrides });

const openSwapPage = (query = "") => {
  window.history.replaceState({}, "", `/swap${query}`);
  const store = makeStore();
  render(
    <Provider store={store}>
      <SwapTab />
    </Provider>
  );

  const select = (...assets: AssetPayload[]) =>
    act(async () => {
      assets.forEach((payload) => store.dispatch(setAsset(payload)));
    });

  return { store, select };
};

describe("SwapTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    makeQuote.mockResolvedValue(true);
    findAssetByContract.mockResolvedValue(null);
  });

  describe("opening the page", () => {
    it("fills the pair from a link, with token details from the catalog", async () => {
      findAssetByContract.mockImplementation(async (_platform: string, contractAddress: string) =>
        contractAddress === USDC
          ? { symbol: "USDC", logoSrc: "/usdc.svg", contractAddress: USDC, isTrusted: true }
          : null
      );

      const { store } = openSwapPage(
        `?from=native&fromChain=${ETHEREUM}&to=${USDC}&toChain=${ETHEREUM}&amount=0.5`
      );

      await waitFor(() => expect(makeQuote).toHaveBeenCalled());
      expect(store.getState().tradeAssets.swapFrom).toMatchObject({
        contractAddress: "native",
        chainId: ETHEREUM,
        amount: "0.5",
      });
      expect(store.getState().tradeAssets.swapTo).toMatchObject({
        contractAddress: USDC,
        symbol: "USDC",
        logoUrl: "/usdc.svg",
        isTrusted: true,
      });
    });

    it("starts empty without a link", () => {
      const { store } = openSwapPage();

      expect(store.getState().tradeAssets.swapFrom.contractAddress).toBeNull();
      expect(makeQuote).not.toHaveBeenCalled();
    });
  });

  describe("quoting", () => {
    it("asks for a quote once the pair and amount are set", async () => {
      const { select } = openSwapPage();

      await select(asset({}), usdc());
      expect(makeQuote).not.toHaveBeenCalled();

      await select(asset({ amount: "1" }));
      expect(makeQuote).toHaveBeenCalledTimes(1);
    });

    it("clears the received amount when the entered amount is no longer valid", async () => {
      const { store, select } = openSwapPage();
      await select(asset({ amount: "1" }), usdc({ amount: "3000" }));

      await act(async () => {
        store.dispatch(setAmount({ tabName: "swapFrom", amount: "0" }));
      });

      expect(store.getState().tradeAssets.swapTo.amount).toBe("");
    });

    it("does not quote while the Solana receiver address is invalid", async () => {
      const { store, select } = openSwapPage();
      await select(asset({}), usdc({ chainId: SOLANA_CHAIN_ID }));
      await act(async () => {
        store.dispatch(setCrossChainReceiverAddress("not-an-address"));
      });

      await select(asset({ amount: "1" }));

      expect(screen.getByLabelText("crossChainReceiverLabel")).toHaveClass(
        "sw-receiver-input--invalid"
      );
      expect(makeQuote).not.toHaveBeenCalled();
    });
  });

  describe("pairs that cannot be swapped", () => {
    it("drops TON when the other token is on another network", async () => {
      const { store, select } = openSwapPage();

      await select(asset({ symbol: "TON", chainId: TON_CHAIN_ID }), usdc());

      expect(store.getState().tradeAssets.swapFrom.contractAddress).toBeNull();
      expect(store.getState().tradeAssets.swapTo.contractAddress).toBe(USDC);
      expect(toastInfo).toHaveBeenCalledWith("tonCrossChainRemovedToast", expect.anything());
    });

    it("drops the second token when both sides are the same", async () => {
      const { store, select } = openSwapPage();

      await select(usdc({ tabName: "swapFrom" }), usdc());

      expect(store.getState().tradeAssets.swapFrom.contractAddress).toBe(USDC);
      expect(store.getState().tradeAssets.swapTo.contractAddress).toBeNull();
    });

    it("moves the header to a network that only supports same-chain swaps", async () => {
      const { store, select } = openSwapPage();

      await select(asset({ symbol: "FTM", chainId: FANTOM }));

      expect(store.getState().tradeChain.chainLocalId).toBe("fantom");
    });

    it("clears the Solana receiver address when the route no longer needs it", async () => {
      const { store, select } = openSwapPage();
      await select(asset({}), usdc({ chainId: SOLANA_CHAIN_ID }));
      await act(async () => {
        store.dispatch(setCrossChainReceiverAddress("receiver"));
      });

      await select(usdc());

      expect(store.getState().tradeSwapSettings.crossChainReceiverAddress).toBe("");
    });
  });

  describe("a native token the route cannot take", () => {
    const flagRoute = async (store: ReturnType<typeof makeStore>) =>
      act(async () => {
        store.dispatch(setNativeUnsupportedRoute(`${ETHEREUM}:${POLYGON}`));
      });

    it("switches to the wrapped token and lets the user undo it", async () => {
      findAssetByContract.mockResolvedValue({
        symbol: "WETH",
        logoSrc: "/weth.svg",
        contractAddress: WETH,
      });
      const { store, select } = openSwapPage();
      await select(asset({ amount: "1" }), usdc({ chainId: POLYGON }));

      await flagRoute(store);

      await screen.findByText("autoWrapNotice");
      expect(store.getState().tradeAssets.swapFrom).toMatchObject({
        contractAddress: WETH,
        chainId: ETHEREUM,
        amount: "1",
      });

      await act(async () => {
        fireEvent.click(screen.getByText("autoWrapUndo"));
      });

      expect(store.getState().tradeAssets.swapFrom).toMatchObject({
        contractAddress: "native",
        symbol: "ETH",
        amount: "1",
      });
      expect(screen.queryByText("autoWrapNotice")).toBeNull();
    });

    it("clears the token and explains why when no wrapped token is found", async () => {
      const { store, select } = openSwapPage();
      await select(asset({ amount: "1" }), usdc({ chainId: POLYGON }));

      await flagRoute(store);

      await waitFor(() => expect(store.getState().tradeAssets.swapFrom.contractAddress).toBeNull());
      expect(toastInfo).toHaveBeenCalledWith("crossChainNativeSrcToast", expect.anything());
    });

    it("forgets the flag when the route changes", async () => {
      const { store, select } = openSwapPage();
      await select(asset({ amount: "1" }), usdc({ chainId: POLYGON }));
      await flagRoute(store);

      await select(asset({ amount: "1" }), usdc({ chainId: 10 }));

      expect(store.getState().tradeSwapSettings.nativeUnsupportedRoute).toBeNull();
    });
  });
});
