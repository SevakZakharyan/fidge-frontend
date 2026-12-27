// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";

// next-intl: passthrough translator so t('key') === 'key'.
vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));
// Network + analytics are the side-effects we want to observe/suppress.
const fetchSwapQuote = vi.fn();
vi.mock("@/services/api/swapQuote", () => ({
  fetchSwapQuote: (p: unknown) => fetchSwapQuote(p),
}));
const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/utils/toast", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/toast")>()),
  toastError,
}));

import { makeStore } from "@/redux/store";
import { setAsset, setAmount } from "@/redux/features/tradeAssetsSlice";
import { setWalletAddress } from "@/redux/features/walletSlice";
import { useSwapQuote } from "@/hooks/useSwapQuote";

const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

const goodQuote = {
  quoteId: "q1",
  destAmount: "3000",
  srcUsdAmount: "3000",
  networkCostUsd: "0.5",
  gasCost: "0",
  gasCostInNativeToken: "0",
  fee: "3",
  feePercent: 0.1,
  qSource: 0,
  maxSlippage: 0.5,
  minimumReceive: "2970",
  maxSlippagePercent: 0.5,
};

function setup(seed: (store: ReturnType<typeof makeStore>) => void) {
  const store = makeStore();
  // A quotable ETH -> USDC pair on ethereum.
  store.dispatch(
    setAsset({
      tabName: "swapFrom",
      logoUrl: null,
      symbol: "ETH",
      contractAddress: "native",
      chainId: 1,
      amount: "1",
    })
  );
  store.dispatch(
    setAsset({
      tabName: "swapTo",
      logoUrl: null,
      symbol: "USDC",
      contractAddress: USDC,
      chainId: 1,
      amount: "",
    })
  );
  seed(store);

  const onStopPolling = vi.fn();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result } = renderHook(() => useSwapQuote({ onStopPolling }), { wrapper });

  return { store, onStopPolling, makeQuote: result.current };
}

describe("useSwapQuote", () => {
  beforeEach(() => {
    fetchSwapQuote.mockReset();
    toastError.mockReset();
  });

  it("PRE-CONNECT: omits walletAddress from the quote payload when no wallet is connected", async () => {
    fetchSwapQuote.mockResolvedValue(goodQuote);
    const { makeQuote } = setup(() => {});

    await makeQuote();

    expect(fetchSwapQuote).toHaveBeenCalledTimes(1);
    const payload = fetchSwapQuote.mock.calls[0][0];
    expect(payload).not.toHaveProperty("walletAddress");
    // Core pair fields still present so the backend can quote.
    expect(payload).toMatchObject({
      swapFromContractAddress: "native",
      swapToContractAddress: USDC,
      swapFromAmount: "1",
      fromChainId: 1,
      toChainId: 1,
    });
  });

  it("CONNECTED: includes the source-chain signer address once a wallet is connected", async () => {
    fetchSwapQuote.mockResolvedValue(goodQuote);
    const { makeQuote } = setup((store) =>
      store.dispatch(
        setWalletAddress({ walletAddress: "0xSIGNER", provider: "MetaMask", chainType: "evm" })
      )
    );

    await makeQuote();

    expect(fetchSwapQuote.mock.calls[0][0]).toMatchObject({ walletAddress: "0xSIGNER" });
  });

  it("on success, writes the destination amount + trade details into the store and returns true", async () => {
    fetchSwapQuote.mockResolvedValue(goodQuote);
    const { makeQuote, store } = setup(() => {});

    const ok = await makeQuote();

    expect(ok).toBe(true);
    expect(store.getState().tradeAssets.swapTo.amount).toBe("3000");
    expect(store.getState().swapQuoteDetails.receivingAtLeast).toBe("2970");
  });

  it("on a TOKEN_NOT_SUPPORTED error, stops polling, clears the pair, and returns false", async () => {
    fetchSwapQuote.mockRejectedValue({ code: "TOKEN_NOT_SUPPORTED" });
    const { makeQuote, store, onStopPolling } = setup(() => {});

    const ok = await makeQuote();

    expect(ok).toBe(false);
    expect(onStopPolling).toHaveBeenCalled();
    expect(store.getState().tradeAssets.swapFrom.contractAddress).toBeNull();
  });

  it("discards a stale quote when the sell amount is CLEARED mid-request (dest stays empty)", async () => {
    const { store, makeQuote } = setup(() => {});
    // The user clears the sell amount WHILE the quote request is in flight.
    fetchSwapQuote.mockImplementation(async () => {
      store.dispatch(setAmount({ tabName: "swapFrom", amount: "" }));

      return goodQuote;
    });

    const ok = await makeQuote();

    expect(ok).toBe(false);
    expect(store.getState().tradeAssets.swapTo.amount).toBe(""); // NOT re-populated by the stale quote
  });

  it("discards a stale quote when the sell amount CHANGES mid-request", async () => {
    const { store, makeQuote } = setup(() => {});
    fetchSwapQuote.mockImplementation(async () => {
      store.dispatch(setAmount({ tabName: "swapFrom", amount: "2" })); // changed from '1'

      return goodQuote;
    });

    const ok = await makeQuote();

    expect(ok).toBe(false);
    expect(store.getState().tradeAssets.swapTo.amount).toBe("");
  });

  it("reads the FRESHEST store state at call time (not the state at hook-mount)", async () => {
    fetchSwapQuote.mockResolvedValue(goodQuote);
    const { makeQuote, store } = setup(() => {});

    // Change the amount AFTER the hook mounted; makeQuote must use the new value.
    store.dispatch(
      setAsset({
        tabName: "swapFrom",
        logoUrl: null,
        symbol: "ETH",
        contractAddress: "native",
        chainId: 1,
        amount: "2.5",
      })
    );
    await makeQuote();

    expect(fetchSwapQuote.mock.calls[0][0].swapFromAmount).toBe("2.5");
  });

  describe("error branches → specific toast + polling behaviour", () => {
    it.each([
      [
        "smallAmount",
        { smallAmount: true },
        "SwapConfirmation.messages.rejected.smallAmount",
        true,
      ],
      [
        "crossChainNativeNotAllowed",
        { crossChainNativeNotAllowed: true },
        "crossChainNativeNotAllowed",
        true,
      ],
      [
        "quoteEstimationError code",
        { code: "QUOTE_ESTIMATION_ERROR" },
        "quoteEstimationError",
        true,
      ],
      [
        "classicSwapNotSupportedOnSolana",
        { classicSwapNotSupportedOnSolana: true },
        "classicSwapNotSupportedOnSolana",
        true,
      ],
      [
        "routeTemporarilyUnavailable",
        { routeTemporarilyUnavailable: true },
        "evmSolanaCrossChainDisabled",
        true,
      ],
    ])("%s toasts the matching message and stops polling", async (_label, err, msgKey, stops) => {
      fetchSwapQuote.mockRejectedValue(err);
      const { makeQuote, onStopPolling } = setup(() => {});

      const ok = await makeQuote();

      expect(ok).toBe(false);
      expect(toastError).toHaveBeenCalledWith(msgKey);
      expect(onStopPolling).toHaveBeenCalledTimes(stops ? 1 : 0);
    });

    it("maxImpactReached sets the store flag and stops polling", async () => {
      fetchSwapQuote.mockRejectedValue({ maxImpactReached: true });
      const { makeQuote, store, onStopPolling } = setup(() => {});

      await makeQuote();

      expect(store.getState().swapQuoteDetails.maxImpactReached).toBe(true);
      expect(onStopPolling).toHaveBeenCalled();
    });

    it("an unknown error shows the generic message but does NOT stop polling (keeps retrying)", async () => {
      fetchSwapQuote.mockRejectedValue(new Error("network blip"));
      const { makeQuote, onStopPolling } = setup(() => {});

      const ok = await makeQuote();

      expect(ok).toBe(false);
      expect(toastError).toHaveBeenCalledWith("wentWrong");
      expect(onStopPolling).not.toHaveBeenCalled();
    });
  });
});
