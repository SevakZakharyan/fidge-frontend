import { describe, expect, it } from "vitest";

import { SOLANA_CHAIN_ID, TON_CHAIN_ID } from "@/shared/constants/chains";
import {
  isWalletCompatibleWithSourceChain,
  walletAddressForSwapFrom,
} from "../wallet-address-for-swap";
import type { WalletState } from "@/redux/features/walletSlice";

const ETHEREUM_CHAIN_ID = 1;
const TON_ADDRESS = "UQAeCZGBnVxwIK1Sn1wm-CTALzeUiNyNSbMZQYeMvy86q1KR";
const EVM_ADDRESS = "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bE";

/** Minimal WalletState factory — only the fields the helpers read. */
const makeWallet = (overrides: Partial<WalletState>): WalletState =>
  ({
    provider: null,
    walletAddress: "",
    activeChainType: "evm",
    accounts: [],
    ...overrides,
  }) as WalletState;

describe("isWalletCompatibleWithSourceChain", () => {
  it("allows a TON swap only when connected via TON Connect", () => {
    const tonWallet = makeWallet({ provider: "TonConnect" });
    const evmWallet = makeWallet({ provider: "MetaMask" });

    expect(isWalletCompatibleWithSourceChain(tonWallet, TON_CHAIN_ID)).toBe(true);
    expect(isWalletCompatibleWithSourceChain(evmWallet, TON_CHAIN_ID)).toBe(false);
  });

  it("blocks a TON wallet from signing EVM/Solana swaps", () => {
    const tonWallet = makeWallet({ provider: "TonConnect" });

    expect(isWalletCompatibleWithSourceChain(tonWallet, ETHEREUM_CHAIN_ID)).toBe(false);
    expect(isWalletCompatibleWithSourceChain(tonWallet, SOLANA_CHAIN_ID)).toBe(false);
  });

  it("allows EVM/Solana swaps for non-TON providers", () => {
    const evmWallet = makeWallet({ provider: "WalletConnect" });

    expect(isWalletCompatibleWithSourceChain(evmWallet, ETHEREUM_CHAIN_ID)).toBe(true);
    expect(isWalletCompatibleWithSourceChain(evmWallet, SOLANA_CHAIN_ID)).toBe(true);
  });
});

describe("walletAddressForSwapFrom (TON)", () => {
  it("returns the TON account address for a TON swap", () => {
    const wallet = makeWallet({
      provider: "TonConnect",
      walletAddress: TON_ADDRESS,
      activeChainType: "ton",
      accounts: [{ address: TON_ADDRESS, chainType: "ton", provider: "TonConnect" }],
    });

    expect(walletAddressForSwapFrom(wallet, TON_CHAIN_ID)).toBe(TON_ADDRESS);
  });

  it("never returns an EVM address as the TON signer", () => {
    const evmWallet = makeWallet({
      provider: "MetaMask",
      walletAddress: EVM_ADDRESS,
      activeChainType: "evm",
      accounts: [{ address: EVM_ADDRESS, chainType: "evm", provider: "MetaMask" }],
    });

    expect(walletAddressForSwapFrom(evmWallet, TON_CHAIN_ID)).toBeNull();
  });
});
