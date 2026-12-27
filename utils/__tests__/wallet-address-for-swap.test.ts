import { describe, it, expect } from "vitest";

import type { WalletState } from "@/redux/features/walletSlice";
import { SOLANA_CHAIN_ID, TON_CHAIN_ID } from "@/shared";
import { walletAddressForSwapFrom } from "@/utils/wallet-address-for-swap";

const wallet = (over: Partial<WalletState> = {}): WalletState =>
  ({
    walletAddress: "",
    balance: null,
    provider: null,
    walletAssets: [],
    activeChainType: "evm",
    accounts: [],
    ...over,
  }) as WalletState;

const ETH_CHAIN = 1;

describe("walletAddressForSwapFrom", () => {
  describe("EVM source chain", () => {
    it("returns the EVM walletAddress", () => {
      expect(walletAddressForSwapFrom(wallet({ walletAddress: "0xabc" }), ETH_CHAIN)).toBe("0xabc");
    });
    it("returns null when no EVM address is set", () => {
      expect(walletAddressForSwapFrom(wallet({ walletAddress: "" }), ETH_CHAIN)).toBeNull();
    });
  });

  describe("Solana source chain", () => {
    it("prefers a solana account address", () => {
      const w = wallet({
        walletAddress: "0xevm",
        accounts: [{ chainType: "solana", address: "SoLPUBKEY" }] as WalletState["accounts"],
      });
      expect(walletAddressForSwapFrom(w, SOLANA_CHAIN_ID)).toBe("SoLPUBKEY");
    });
    it("falls back to walletAddress when the active chain type is solana", () => {
      const w = wallet({ walletAddress: "SoLACTIVE", activeChainType: "solana" });
      expect(walletAddressForSwapFrom(w, SOLANA_CHAIN_ID)).toBe("SoLACTIVE");
    });
    it("returns null when there is no solana signer (EVM-only wallet)", () => {
      const w = wallet({ walletAddress: "0xevm", activeChainType: "evm" });
      expect(walletAddressForSwapFrom(w, SOLANA_CHAIN_ID)).toBeNull();
    });
  });

  describe("TON source chain (isolated track — never uses an EVM/Solana address)", () => {
    it("prefers a ton account address", () => {
      const w = wallet({
        walletAddress: "0xevm",
        accounts: [{ chainType: "ton", address: "EQTON" }] as WalletState["accounts"],
      });
      expect(walletAddressForSwapFrom(w, TON_CHAIN_ID)).toBe("EQTON");
    });
    it("falls back to walletAddress when the active chain type is ton", () => {
      const w = wallet({ walletAddress: "EQACTIVE", activeChainType: "ton" });
      expect(walletAddressForSwapFrom(w, TON_CHAIN_ID)).toBe("EQACTIVE");
    });
    it("returns null when connected via EVM only (no cross-contamination)", () => {
      const w = wallet({ walletAddress: "0xevm", activeChainType: "evm" });
      expect(walletAddressForSwapFrom(w, TON_CHAIN_ID)).toBeNull();
    });
  });
});
