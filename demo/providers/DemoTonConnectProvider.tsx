"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { setChain } from "@/redux/features/tradeChainSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { ALL_NETWORKS_LOCAL_ID } from "@/shared";

/** Keeps the TON Connect bridge's network scoping: TON while connected, all networks afterwards. */
const DemoTonConnectProvider = ({ children }: { children: ReactNode }) => {
  const dispatch = useAppDispatch();
  const isTonConnected = useAppSelector((state) => state.wallet.provider === "TonConnect");
  const wasTonConnectedRef = useRef(false);

  useEffect(() => {
    if (isTonConnected === wasTonConnectedRef.current) {
      return;
    }

    wasTonConnectedRef.current = isTonConnected;
    dispatch(
      setChain({ chainLocalId: isTonConnected ? "the-open-network" : ALL_NETWORKS_LOCAL_ID })
    );
  }, [dispatch, isTonConnected]);

  return <>{children}</>;
};

export default DemoTonConnectProvider;
