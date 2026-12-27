"use client";

import { MetaMaskSDK } from "@metamask/sdk";
import { ReactNode, useEffect } from "react";

import MetaMaskService from "@/services/wallets/MetaMaskService";

/** Starts the MetaMask SDK once, in the browser, and hands it to the wallet service. */
export const MetaMaskProvider = ({ children }: { children: ReactNode }) => {
  useEffect(() => {
    const metaMaskService = MetaMaskService.getInstance();

    if (metaMaskService.sdk !== null) return;

    metaMaskService.initSdk(
      new MetaMaskSDK({
        dappMetadata: { name: "Fidge", url: window.location.href },
      })
    );
  }, []);

  return <>{children}</>;
};
