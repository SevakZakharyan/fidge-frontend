// @vitest-environment jsdom
import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { WalletToken } from "@/redux/features/walletSlice";
import type { SendTokenParams } from "@/types/swap";
import type Asset from "@/types/asset";

const walletService = vi.hoisted(() => ({
  setTranslations: vi.fn(),
  sendToken: vi.fn(async (params: SendTokenParams) => {
    params.onSubmitted?.();

    return "0xhash";
  }),
  sendSolanaToken: vi.fn(async () => "signature"),
}));
const picker = vi.hoisted(() => ({ asset: null as unknown }));

vi.mock("@/services/wallets/WalletServiceFactory", () => ({
  createWalletService: () => walletService,
}));
vi.mock("@/app/[transactionType]/partials/ConnectWalletBtn", () => ({
  default: () => <button>Connect</button>,
}));
vi.mock("@/components/images/ImageWithSkeleton", () => ({ default: () => null }));
vi.mock("@/app/[transactionType]/partials/AssetsModal", () => ({
  default: ({ selectAsset }: { selectAsset: (asset: Asset) => void }) => (
    <button onClick={() => selectAsset(picker.asset as Asset)}>Pick asset</button>
  ),
}));

import SendTab from "@/app/[transactionType]/partials/SendTab";
import englishMessages from "@/messages/en.json";
import chainsReducer from "@/redux/features/chainsSlice";
import walletReducer, { setWalletAddress, setWalletAssets } from "@/redux/features/walletSlice";

const EVM_ADDRESS = "0x000000000000000000000000000000000000dEaD";
const SOLANA_ADDRESS = "11111111111111111111111111111111";
const INSUFFICIENT_FUNDS = englishMessages.insufficientFunds;

const ETH = {
  platform: "ethereum",
  contractAddress: "native",
  symbol: "eth",
  logoSrc: "",
} as Asset;
const SOLANA_TOKEN = {
  platform: "solana",
  contractAddress: "mint",
  symbol: "bonk",
  logoSrc: "",
} as Asset;

const walletToken = (token: Partial<WalletToken>) => token as WalletToken;
const ETH_BALANCE = walletToken({
  chainLocalId: "ethereum",
  tokenAddress: null,
  balanceFormatted: "2.5",
  decimals: 18,
});

const renderSendTab = () => {
  const store = configureStore({
    reducer: { chains: chainsReducer, wallet: walletReducer },
    preloadedState: {
      chains: { chains: { ethereum: { chainId: 1 }, solana: { chainId: 501 } } } as never,
    },
  });

  render(
    <Provider store={store}>
      <NextIntlClientProvider locale="en" messages={englishMessages}>
        <SendTab />
      </NextIntlClientProvider>
    </Provider>
  );

  return {
    connectWallet: (assets: WalletToken[]) =>
      act(() => {
        store.dispatch(
          setWalletAddress({ walletAddress: EVM_ADDRESS, provider: "MetaMask", chainType: "evm" })
        );
        store.dispatch(setWalletAssets(assets));
      }),
  };
};

const pickAsset = (asset: Asset) => {
  picker.asset = asset;
  fireEvent.click(screen.getByText(englishMessages.select.token));
  fireEvent.click(screen.getByText("Pick asset"));
};
const amountInput = () => screen.getByPlaceholderText<HTMLInputElement>("0");
const enterAmount = (value: string) => fireEvent.change(amountInput(), { target: { value } });
const enterRecipient = (value: string) => {
  const [, recipientInput] = screen.getAllByRole("textbox");
  fireEvent.change(recipientInput, { target: { value } });
};
const sendButton = () => screen.getByText(englishMessages.Send);

describe("SendTab", () => {
  beforeEach(() => vi.clearAllMocks());

  it("blocks an amount above the balance when the wallet connects after the amount was entered", () => {
    const { connectWallet } = renderSendTab();
    pickAsset(ETH);
    enterAmount("50");
    enterRecipient(EVM_ADDRESS);

    connectWallet([ETH_BALANCE]);

    expect(screen.getByText(INSUFFICIENT_FUNDS)).toBeInTheDocument();
    expect(sendButton().className).toContain("pointer-events-none");
  });

  it("sends an affordable amount and clears the form once it is submitted", async () => {
    const { connectWallet } = renderSendTab();
    connectWallet([ETH_BALANCE]);
    pickAsset(ETH);
    enterAmount("2.5");
    enterRecipient(EVM_ADDRESS);

    expect(screen.queryByText(INSUFFICIENT_FUNDS)).toBeNull();
    fireEvent.click(sendButton());

    await waitFor(() =>
      expect(walletService.sendToken).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: "2.5",
          chainId: 1,
          decimals: 18,
          recipientAddress: EVM_ADDRESS,
          tokenAddress: "native",
        })
      )
    );
    expect(amountInput().value).toBe("");
  });

  it("passes the decimals reported by the wallet, not a default, for a Solana token", async () => {
    const { connectWallet } = renderSendTab();
    connectWallet([
      walletToken({
        chainLocalId: "solana",
        tokenAddress: "mint",
        balanceFormatted: "10",
        decimals: 6,
      }),
    ]);
    pickAsset(SOLANA_TOKEN);
    enterAmount("1");
    enterRecipient(SOLANA_ADDRESS);
    fireEvent.click(sendButton());

    await waitFor(() =>
      expect(walletService.sendSolanaToken).toHaveBeenCalledWith(
        expect.objectContaining({ decimals: 6 }),
        EVM_ADDRESS
      )
    );
  });

  it.each(["0", "0.", "."])('keeps sending disabled for the amount "%s"', (amount) => {
    const { connectWallet } = renderSendTab();
    connectWallet([ETH_BALANCE]);
    pickAsset(ETH);
    enterRecipient(EVM_ADDRESS);
    enterAmount(amount);

    expect(sendButton().className).toContain("pointer-events-none");
    expect(screen.queryByText(INSUFFICIENT_FUNDS)).toBeNull();
  });

  it("explains when the recipient belongs to another network", () => {
    const { connectWallet } = renderSendTab();
    connectWallet([ETH_BALANCE]);
    pickAsset(ETH);
    enterRecipient(SOLANA_ADDRESS);

    expect(screen.getByRole("alert")).toHaveTextContent(englishMessages.SendTab.evmAddressRequired);
  });
});
