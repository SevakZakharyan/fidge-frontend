// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SwapExecuteResult } from "@/types/swap";

const walletService = vi.hoisted(() => ({
  setTranslations: vi.fn(),
  setStatusCallback: vi.fn(),
  ensureSolanaSigningReady: vi.fn(async () => true),
  executeSwap: vi.fn(),
}));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/services/wallets/WalletServiceFactory", () => ({
  createWalletService: () => walletService,
}));
vi.mock("@/utils/toast", () => ({ toastError: vi.fn(), toastInfo: vi.fn() }));

import ReviewSwapDetails from "@/app/[transactionType]/partials/_swap/ReviewSwapDetails";
import { setAsset } from "@/redux/features/tradeAssetsSlice";
import { addAccount, setWalletAddress, type WalletState } from "@/redux/features/walletSlice";
import { makeStore } from "@/redux/store";
import { SOLANA_CHAIN_ID } from "@/shared";
import { toastError, toastInfo } from "@/utils/toast";

const EVM_ADDRESS = "0x000000000000000000000000000000000000dEaD";
const SOLANA_ADDRESS = "11111111111111111111111111111111";

interface Setup {
  fromChainId?: number;
  toChainId?: number;
  provider?: WalletState["provider"];
  hasSolanaAccount?: boolean;
}

const renderReview = ({
  fromChainId = 1,
  toChainId = 1,
  provider = "MetaMask",
  hasSolanaAccount = false,
}: Setup = {}) => {
  const store = makeStore();
  const close = vi.fn();
  const token = { logoUrl: "/logo-white.svg", amount: "1", isTrusted: true };
  store.dispatch(
    setAsset({
      ...token,
      tabName: "swapFrom",
      symbol: "eth",
      contractAddress: "native",
      chainId: fromChainId,
    })
  );
  store.dispatch(
    setAsset({
      ...token,
      tabName: "swapTo",
      symbol: "usdc",
      contractAddress: "0xusdc",
      chainId: toChainId,
    })
  );
  store.dispatch(
    setWalletAddress({ walletAddress: EVM_ADDRESS, provider: provider!, chainType: "evm" })
  );
  if (hasSolanaAccount) {
    store.dispatch(
      addAccount({ address: SOLANA_ADDRESS, chainType: "solana", provider: provider! })
    );
  }
  render(
    <Provider store={store}>
      <ReviewSwapDetails closeParentModal={close} />
    </Provider>
  );

  return { store, close };
};

const confirm = () => act(async () => fireEvent.click(screen.getByText("ReviewSwap.confirm")));
const swapResult = (result: SwapExecuteResult) =>
  walletService.executeSwap.mockResolvedValue(result);

describe("ReviewSwapDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    walletService.ensureSolanaSigningReady.mockResolvedValue(true);
  });

  it("hands a submitted swap over to the status pill and closes", async () => {
    swapResult({ success: true, swapIntentId: "intent", externalId: "0xhash" });
    const { store, close } = renderReview({ toChainId: 137 });

    await confirm();

    expect(walletService.executeSwap).toHaveBeenCalledWith(
      expect.objectContaining({ fromChainId: 1, toChainId: 137, walletAddress: EVM_ADDRESS })
    );
    expect(store.getState().swapTracker.swaps.intent).toMatchObject({
      kind: "cross-chain",
      externalId: "0xhash",
      fromSymbol: "eth",
    });
    expect(close).toHaveBeenCalledOnce();
  });

  it("explains a failed swap, stops refreshing the quote and tracks nothing", async () => {
    swapResult({ success: false, slippageExceeded: true });
    const { store } = renderReview();

    await confirm();

    expect(toastError).toHaveBeenCalledExactlyOnceWith(
      "SwapConfirmation.messages.slippageExceeded"
    );
    expect(store.getState().swapQuoteSettings.retries).toBe(0);
    expect(store.getState().swapTracker.swaps).toEqual({});
  });

  it("remembers a route that cannot take the native token", async () => {
    swapResult({ success: false, nativeCrossChainUnsupported: true });
    const { store } = renderReview({ toChainId: 137 });

    await confirm();

    expect(store.getState().tradeSwapSettings.nativeUnsupportedRoute).toBe("1:137");
    expect(toastInfo).toHaveBeenCalledOnce();
    expect(toastError).not.toHaveBeenCalled();
  });

  it.each<[string, Setup, string]>([
    ["a TON wallet for an EVM swap", { provider: "TonConnect" }, "ReviewSwap.nonTonWalletRequired"],
    [
      "a wallet without a Solana account",
      { fromChainId: SOLANA_CHAIN_ID, toChainId: SOLANA_CHAIN_ID },
      "ReviewSwap.solanaSignerRequired",
    ],
  ])("refuses %s, and leaves the loading state", async (_wallet, setup, message) => {
    const { store, close } = renderReview(setup);

    await confirm();

    expect(toastError).toHaveBeenCalledExactlyOnceWith(message);
    expect(walletService.executeSwap).not.toHaveBeenCalled();
    expect(store.getState().confirmedSwap.state).toBeNull();
    expect(close).not.toHaveBeenCalled();
  });

  it("refuses a Solana swap when the wallet does not get ready to sign it", async () => {
    walletService.ensureSolanaSigningReady.mockResolvedValue(false);
    renderReview({
      fromChainId: SOLANA_CHAIN_ID,
      toChainId: SOLANA_CHAIN_ID,
      hasSolanaAccount: true,
    });

    await confirm();

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("SendTab.metamaskSolanaNotSupported")
    );
    expect(walletService.executeSwap).not.toHaveBeenCalled();
  });
});
