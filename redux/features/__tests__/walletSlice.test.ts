import { describe, it, expect, vi } from "vitest";

// Keep the reducer isolated from the heavy ethers/shared ton-address util. We drive the
// Ton heuristic explicitly per-test via this mock.
const isLikelyTonAddress = vi.fn<(addr: string) => boolean>(() => false);
vi.mock("@/utils/cross-chain-receiver-address", () => ({
  isLikelyTonAddress: (addr: string) => isLikelyTonAddress(addr),
}));

import walletReducer, {
  setWalletAddress,
  setBalance,
  setWalletAssets,
  addAccount,
  switchActiveChain,
  disconnect,
  type WalletState,
  type WalletToken,
} from "../walletSlice";

const EVM_ADDR = "0xC5178a1B5c0E9F7d3f9b3b1c2d3e4f5061728394";
const SOL_ADDR = "2Sh8JhbSomeBase58SolanaAddressSKtg4";
const TON_ADDR = "EQAbcTonFriendlyAddress";

function baseState(overrides: Partial<WalletState> = {}): WalletState {
  return {
    walletAddress: "",
    balance: null,
    walletAssets: [],
    provider: null,
    activeChainType: "evm",
    accounts: [],
    ...overrides,
  };
}

describe("walletSlice", () => {
  describe("setWalletAddress", () => {
    it("uses the explicit chainType when provided (no guessing)", () => {
      // A Solana address explicitly tagged evm must stay evm — this is exactly the bug where a
      // namespace-less address was mis-filed. Explicit wins over the address shape.
      const next = walletReducer(
        baseState(),
        setWalletAddress({ walletAddress: SOL_ADDR, provider: "WalletConnect", chainType: "evm" })
      );

      expect(next.walletAddress).toBe(SOL_ADDR);
      expect(next.provider).toBe("WalletConnect");
      expect(next.activeChainType).toBe("evm");
    });

    it("falls back to matching a known account by address", () => {
      const state = baseState({
        accounts: [{ address: SOL_ADDR, chainType: "solana", provider: "WalletConnect" }],
      });

      const next = walletReducer(
        state,
        setWalletAddress({ walletAddress: SOL_ADDR, provider: "WalletConnect" })
      );

      expect(next.activeChainType).toBe("solana");
    });

    it("falls back to evm for a 0x address with no matching account", () => {
      const next = walletReducer(
        baseState({ activeChainType: "solana" }),
        setWalletAddress({ walletAddress: EVM_ADDR, provider: "MetaMask" })
      );

      expect(next.activeChainType).toBe("evm");
    });

    it("falls back to ton when the address looks like a Ton address", () => {
      isLikelyTonAddress.mockReturnValueOnce(true);

      const next = walletReducer(
        baseState(),
        setWalletAddress({ walletAddress: TON_ADDR, provider: "TonConnect" })
      );

      expect(next.activeChainType).toBe("ton");
    });

    it("falls back to solana for a non-0x, non-ton address", () => {
      isLikelyTonAddress.mockReturnValueOnce(false);

      const next = walletReducer(
        baseState({ activeChainType: "evm" }),
        setWalletAddress({ walletAddress: SOL_ADDR, provider: "WalletConnect" })
      );

      expect(next.activeChainType).toBe("solana");
    });
  });

  describe("addAccount", () => {
    it("adds a new account per chain type", () => {
      let state = baseState();
      state = walletReducer(
        state,
        addAccount({ address: EVM_ADDR, chainType: "evm", provider: "WalletConnect" })
      );
      state = walletReducer(
        state,
        addAccount({ address: SOL_ADDR, chainType: "solana", provider: "WalletConnect" })
      );

      expect(state.accounts).toHaveLength(2);
      expect(state.accounts.map((a) => a.chainType)).toEqual(["evm", "solana"]);
    });

    it("replaces (dedupes) an existing account of the same chain type", () => {
      let state = baseState({
        accounts: [{ address: "0xOld", chainType: "evm", provider: "WalletConnect" }],
      });
      state = walletReducer(
        state,
        addAccount({ address: EVM_ADDR, chainType: "evm", provider: "MetaMask" })
      );

      expect(state.accounts).toHaveLength(1);
      expect(state.accounts[0]).toEqual({
        address: EVM_ADDR,
        chainType: "evm",
        provider: "MetaMask",
      });
    });
  });

  describe("single-wallet invariant (accounts belong to ONE provider)", () => {
    // Regression: connect MetaMask (EVM) → disconnect → connect Phantom (Solana) used to show
    // BOTH wallets — the stale EVM account survived next to the new Solana one because
    // addAccount deduped by chainType only. Accounts are the chain accounts of the CURRENT
    // wallet session; an account from a different provider starts a new session.

    it("connect A → disconnect → connect B leaves only B in accounts", () => {
      // Connect MetaMask (EVM): the real flow dispatches addAccount then setWalletAddress.
      let state = baseState();
      state = walletReducer(
        state,
        addAccount({ address: EVM_ADDR, chainType: "evm", provider: "MetaMask" })
      );
      state = walletReducer(
        state,
        setWalletAddress({ walletAddress: EVM_ADDR, provider: "MetaMask", chainType: "evm" })
      );

      state = walletReducer(state, disconnect());

      // Connect Phantom (Solana) via AppKit: setWalletAddress then the reflection addAccount.
      state = walletReducer(
        state,
        setWalletAddress({
          walletAddress: SOL_ADDR,
          provider: "WalletConnect",
          chainType: "solana",
        })
      );
      state = walletReducer(
        state,
        addAccount({ address: SOL_ADDR, chainType: "solana", provider: "WalletConnect" })
      );

      expect(state.accounts).toEqual([
        { address: SOL_ADDR, chainType: "solana", provider: "WalletConnect" },
      ]);
      expect(state.walletAddress).toBe(SOL_ADDR);
      expect(state.activeChainType).toBe("solana");
    });

    it("addAccount from a different provider drops the previous wallet's accounts (even on another chain)", () => {
      // The exact stale-coexistence shape from the bug report: a MetaMask EVM account left
      // behind, then a WalletConnect Solana account arrives. Without the invariant both
      // would coexist (different chainTypes never dedupe).
      const state = baseState({
        accounts: [{ address: EVM_ADDR, chainType: "evm", provider: "MetaMask" }],
      });

      const next = walletReducer(
        state,
        addAccount({ address: SOL_ADDR, chainType: "solana", provider: "WalletConnect" })
      );

      expect(next.accounts).toEqual([
        { address: SOL_ADDR, chainType: "solana", provider: "WalletConnect" },
      ]);
    });

    it("keeps multichain accounts of the SAME provider intact", () => {
      let state = baseState();
      state = walletReducer(
        state,
        addAccount({ address: SOL_ADDR, chainType: "solana", provider: "WalletConnect" })
      );
      state = walletReducer(
        state,
        addAccount({ address: EVM_ADDR, chainType: "evm", provider: "WalletConnect" })
      );

      expect(state.accounts).toHaveLength(2);
      expect(state.accounts.map((a) => a.chainType).sort()).toEqual(["evm", "solana"]);
    });

    it("setWalletAddress with a different provider drops the previous wallet's accounts", () => {
      const state = baseState({
        walletAddress: EVM_ADDR,
        provider: "MetaMask",
        accounts: [
          { address: EVM_ADDR, chainType: "evm", provider: "MetaMask" },
          { address: SOL_ADDR, chainType: "solana", provider: "MetaMask" },
        ],
      });

      const next = walletReducer(
        state,
        setWalletAddress({
          walletAddress: SOL_ADDR,
          provider: "WalletConnect",
          chainType: "solana",
        })
      );

      expect(next.accounts).toEqual([]);
      expect(next.provider).toBe("WalletConnect");
      expect(next.walletAddress).toBe(SOL_ADDR);
    });
  });

  describe("switchActiveChain", () => {
    it("switches to a connected chain and clears volatile data", () => {
      const assets: WalletToken[] = [{ symbol: "SOL" } as WalletToken];
      const state = baseState({
        walletAddress: EVM_ADDR,
        activeChainType: "evm",
        balance: "123",
        walletAssets: assets,
        accounts: [
          { address: EVM_ADDR, chainType: "evm", provider: "WalletConnect" },
          { address: SOL_ADDR, chainType: "solana", provider: "WalletConnect" },
        ],
      });

      const next = walletReducer(state, switchActiveChain("solana"));

      expect(next.activeChainType).toBe("solana");
      expect(next.walletAddress).toBe(SOL_ADDR);
      expect(next.provider).toBe("WalletConnect");
      // Balance + assets are cleared so the UI refetches for the new chain.
      expect(next.balance).toBeNull();
      expect(next.walletAssets).toEqual([]);
    });

    it("is a no-op when there is no account for the target chain", () => {
      const state = baseState({
        walletAddress: EVM_ADDR,
        activeChainType: "evm",
        balance: "123",
        accounts: [{ address: EVM_ADDR, chainType: "evm", provider: "WalletConnect" }],
      });

      const next = walletReducer(state, switchActiveChain("solana"));

      expect(next.activeChainType).toBe("evm");
      expect(next.walletAddress).toBe(EVM_ADDR);
      expect(next.balance).toBe("123");
    });
  });

  describe("disconnect", () => {
    it("resets wallet state back to the initial shape", () => {
      const state = baseState({
        walletAddress: EVM_ADDR,
        balance: "999",
        walletAssets: [{ symbol: "ETH" } as WalletToken],
        provider: "WalletConnect",
        activeChainType: "solana",
        accounts: [{ address: EVM_ADDR, chainType: "evm", provider: "WalletConnect" }],
      });

      const next = walletReducer(state, disconnect());

      expect(next).toEqual(baseState({ activeChainType: "evm" }));
    });
  });

  describe("setBalance / setWalletAssets", () => {
    it("stores balance and assets", () => {
      let state = baseState();
      state = walletReducer(state, setBalance("42"));
      state = walletReducer(state, setWalletAssets([{ symbol: "USDC" } as WalletToken]));

      expect(state.balance).toBe("42");
      expect(state.walletAssets).toHaveLength(1);
    });
  });
});
