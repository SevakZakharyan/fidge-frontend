import type { Wallet } from "@reown/appkit-wallet-button";

type WalletPrimaryChain = "solana" | "evm";

export interface WalletShortcut {
  id: Wallet;
  title: string;
  logo: string;
  /**
   * WalletConnect explorer id. It identifies the wallets that open the site in their own browser.
   */
  explorerId: string;
  /**
   * The namespace to connect first. Asking a Solana wallet such as Phantom for an Ethereum account
   * first fails when the user has only a Solana one.
   */
  primaryChain: WalletPrimaryChain;
  /** Whether to connect the other namespace too, so the user can switch between both accounts. */
  multichain: boolean;
}

/**
 * Wallets listed in the connect dialog. An installed extension connects directly. Otherwise AppKit
 * shows the wallet's QR code or opens its app.
 */
export const APPKIT_WALLET_SHORTCUTS: WalletShortcut[] = [
  {
    id: "trust",
    title: "Trust Wallet",
    logo: "/logos/trust-wallet.png",
    primaryChain: "evm",
    multichain: true,
    explorerId: "4622a2b2d6af1c9844944291e5e7351a6aa24cd7b23099efac1b2fd875da31a0",
  },
  {
    id: "phantom",
    title: "Phantom",
    logo: "/logos/phantom-wallet.png",
    primaryChain: "solana",
    multichain: true,
    explorerId: "a797aa35c0fadbfc1a53e7f675162ed5226968b44a19ee3d24385c64d1d3c393",
  },
  {
    id: "solflare",
    title: "Solflare",
    logo: "/logos/solflare-wallet.png",
    primaryChain: "solana",
    multichain: false,
    explorerId: "1ca0bdd4747578705b1939af023d120677c64fe6ca76add81fda36e350605e79",
  },
  {
    id: "okx",
    title: "OKX Wallet",
    logo: "/logos/okx-wallet.png",
    primaryChain: "evm",
    multichain: true,
    explorerId: "971e689d0a5be527bac79629b4ee9b925e82208e5168b733496a09c0faed0709",
  },
  {
    id: "binance",
    title: "Binance Wallet",
    logo: "/logos/binance-wallet.png",
    primaryChain: "evm",
    multichain: true,
    explorerId: "8a0ee50d1f22f6651afcae7eb4253e52a3310b90af5daef78a8c4929a9bb99d4",
  },
  {
    id: "ledger",
    title: "Ledger",
    logo: "/logos/ledger-wallet.png",
    primaryChain: "evm",
    multichain: true,
    explorerId: "19177a98252e07ddfc9af2083ba8e07ef627cb6103467ffebb3f8f4205fd7927",
  },
];
