import type { Metadata } from "next";

import "@/styles/fonts.css";
import "@/styles/global.css";
import { ThemeProvider } from "next-themes";
import React from "react";
import { ToastContainer } from "react-toastify";

import StoreProvider from "@/app/StoreProvider";
import Footer from "@/components/Footer";
import Header from "@/components/header/Header";
import WalletSessionSync from "@/components/WalletSessionSync";
import SwapStatusIndicator from "@/components/SwapStatusIndicator";
import WalletConnectProvider from "@/context/WalletConnectContext";
import { NextIntlClientProvider } from "next-intl";
import { MetaMaskProvider } from "@/context/MetaMaskContext";
import TonConnectProvider from "@/context/TonConnectContext";
import { headers } from "next/headers";
import DemoBadge from "@/demo/components/DemoBadge";
import DemoWalletDialog from "@/demo/components/DemoWalletDialog";
import { isDemoMode } from "@/demo/config";
import DemoLocaleProvider from "@/demo/providers/DemoLocaleProvider";

const PRELOADED_FONTS = ["/fonts/inter-latin.woff2", "/fonts/roboto-latin.woff2"];

export const metadata: Metadata = {
  metadataBase: new URL("https://www.fidge.net"),
  title: {
    default: "Fidge - Multichain Swap Portfolio Demo",
    template: "%s | Fidge",
  },
  description:
    "Interactive portfolio demo of Fidge, a multichain crypto swap app. All wallets, balances and transactions are simulated.",
  keywords:
    "fidge, portfolio demo, crypto swap interface, DEX aggregator, multichain swap, DeFi bridge",
  alternates: {
    canonical: "https://www.fidge.net/",
  },
  openGraph: {
    title: "Fidge - Multichain Swap Portfolio Demo",
    description:
      "Try the Fidge multichain swap interface with simulated wallets, prices and transactions.",
    url: "https://www.fidge.net/",
    siteName: "Fidge",
    images: [
      {
        url: "/logo-purple.svg",
        alt: "Fidge Crypto Swap Platform",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Fidge - Multichain Swap Portfolio Demo",
    description:
      "Interactive portfolio demo of a multichain crypto swap app, using simulated data.",
    images: ["/logo-purple.svg"],
  },
  applicationName: "Fidge",
  robots: {
    index: false,
    follow: true,
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookies = isDemoMode ? null : (await headers()).get("cookie");
  const LocaleProvider = isDemoMode ? DemoLocaleProvider : React.Fragment;

  return (
    <html suppressHydrationWarning={true} lang="en">
      <head>
        {PRELOADED_FONTS.map((href) => (
          <link
            key={href}
            rel="preload"
            href={href}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
      </head>
      <body>
        <NextIntlClientProvider>
          <LocaleProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="dark"
              enableSystem
              disableTransitionOnChange
            >
              <WalletConnectProvider cookies={cookies}>
                <ToastContainer />
                <StoreProvider>
                  <TonConnectProvider>
                    <MetaMaskProvider>
                      <WalletSessionSync />
                      <Header />
                      <main style={{ paddingTop: 80 }}>{children}</main>
                      {isDemoMode && <DemoBadge />}
                      <Footer />
                      <SwapStatusIndicator />
                      {isDemoMode && <DemoWalletDialog />}
                    </MetaMaskProvider>
                  </TonConnectProvider>
                </StoreProvider>
              </WalletConnectProvider>
            </ThemeProvider>
          </LocaleProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
