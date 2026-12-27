"use client";

import { ReactNode, useEffect, useRef } from "react";
import { TonConnectUIProvider, useTonConnectUI, useTonAddress } from "@tonconnect/ui-react";

import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { addAccount, setWalletAddress, disconnect } from "@/redux/features/walletSlice";
import { setChain } from "@/redux/features/tradeChainSlice";
import { ALL_NETWORKS_LOCAL_ID, TON_CHAIN_ID } from "@/shared";
import TonWalletService from "@/services/wallets/TonWalletService";
import { markUserDisconnect } from "@/services/wallets/user-disconnect-intent";

/** Uses the manifest served by this site, so it works on any host without configuration. */
function resolveManifestUrl(): string {
  if (process.env.NEXT_PUBLIC_TONCONNECT_MANIFEST_URL) {
    return process.env.NEXT_PUBLIC_TONCONNECT_MANIFEST_URL;
  }
  if (typeof window !== "undefined") {
    return `${window.location.origin}/tonconnect-manifest.json`;
  }

  return "https://fidge.net/tonconnect-manifest.json";
}

/**
 * Hands the TON Connect UI to {@link TonWalletService} and copies the connected account to the
 * store, where the rest of the app reads it like any other wallet.
 */
function TonConnectBridge({ children }: { children: ReactNode }) {
  const [tonConnectUI] = useTonConnectUI();
  const tonAddress = useTonAddress();
  const dispatch = useAppDispatch();
  const chainsMap = useAppSelector((state) => state.chains.chains);
  // The network filter changes once on connect and once on disconnect, so it never overrides a
  // network the user picked in between.
  const tonNetworkScopedRef = useRef(false);

  useEffect(() => {
    if (tonConnectUI) {
      TonWalletService.getInstance().initTonConnect(tonConnectUI);
    }
  }, [tonConnectUI]);

  useEffect(() => {
    if (tonAddress) {
      dispatch(addAccount({ address: tonAddress, chainType: "ton", provider: "TonConnect" }));
      dispatch(
        setWalletAddress({ walletAddress: tonAddress, provider: "TonConnect", chainType: "ton" })
      );

      if (!tonNetworkScopedRef.current) {
        const tonChainLocalId = Object.values(chainsMap).find(
          (c) => c.chainId === TON_CHAIN_ID
        )?.chainLocalId;
        if (tonChainLocalId) {
          dispatch(setChain({ chainLocalId: tonChainLocalId }));
          tonNetworkScopedRef.current = true;
        }
      }
    } else {
      if (tonNetworkScopedRef.current) {
        dispatch(setChain({ chainLocalId: ALL_NETWORKS_LOCAL_ID }));
        tonNetworkScopedRef.current = false;
      }
      // Marked as chosen by the user, or the session sync could bring back another wallet's
      // connection.
      if (TonWalletService.getInstance().getAccounts().length > 0) {
        markUserDisconnect();
        dispatch(disconnect());
      }
    }
  }, [tonAddress, dispatch, chainsMap]);

  return <>{children}</>;
}

/** Wraps the app in the TON Connect provider plus the Redux/service bridge. */
export default function TonConnectProvider({ children }: { children: ReactNode }) {
  return (
    <TonConnectUIProvider manifestUrl={resolveManifestUrl()}>
      <TonConnectBridge>{children}</TonConnectBridge>
    </TonConnectUIProvider>
  );
}
