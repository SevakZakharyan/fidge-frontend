"use client";
import { ReactNode, useEffect } from "react";
import { createAppKit } from "@reown/appkit/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cookieToInitialState, WagmiProvider, type Config } from "wagmi";
import WalletConnectService from "@/services/wallets/WalletConnectService";
import { wagmiAdapter, solanaAdapter, projectId, networks } from "@/config/wagmi";
import { mainnet } from "@reown/appkit/networks";
import { isSessionAlreadyGone } from "@/utils/wallet-connect-errors";

const getAppUrl = () => {
  if (typeof window === "undefined") return "https://fidge.net";

  const hostname = window.location.hostname;
  if (hostname === "localhost") return `http://localhost:${window.location.port || "4000"}`;

  return `https://${hostname}`;
};

const queryClient = new QueryClient();

if (!projectId) {
  throw new Error("Project ID is not defined");
}

const metadata = {
  name: "Fidge",
  description: "Fidge allows you to buy and sell cryptocurrencies.",
  url: getAppUrl(),
  icons: ["https://fidge.net/logo-purple.svg"],
};

const sdk = createAppKit({
  adapters: [wagmiAdapter, solanaAdapter],
  projectId,
  networks,
  defaultNetwork: mainnet,
  metadata,
  features: {
    analytics: false,
  },
});

function WalletConnectProvider({
  children,
  cookies,
}: {
  children: ReactNode;
  cookies: string | null;
}) {
  const initialState = cookieToInitialState(wagmiAdapter.wagmiConfig as Config, cookies);
  const walletConnect = WalletConnectService.getInstance();
  walletConnect.initSdk(sdk);

  useEffect(() => {
    // WalletConnect also rejects in the background when a session is already gone.
    const ignoreClosedSession = (event: PromiseRejectionEvent) => {
      if (isSessionAlreadyGone(event.reason)) event.preventDefault();
    };
    window.addEventListener("unhandledrejection", ignoreClosedSession);

    return () => window.removeEventListener("unhandledrejection", ignoreClosedSession);
  }, []);

  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig as Config} initialState={initialState}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}

export default WalletConnectProvider;
