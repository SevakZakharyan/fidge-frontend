"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";

import { installDemoApi } from "@/demo/api";
import { subscribeToDemoState } from "@/demo/state";

const queryClient = new QueryClient();

installDemoApi();

/** Demo replacement for the AppKit/wagmi provider: keeps the query client and starts the mock API. */
const DemoWalletConnectProvider = ({ children }: { children: ReactNode }) => {
  useEffect(
    () =>
      subscribeToDemoState(() => {
        void queryClient.invalidateQueries({ queryKey: ["wallet-assets"] });
      }),
    []
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

export default DemoWalletConnectProvider;
