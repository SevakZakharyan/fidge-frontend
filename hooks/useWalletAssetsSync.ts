"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useIdleTimer } from "react-idle-timer";
import { useDispatch } from "react-redux";

import { setBalance, setWalletAssets, type WalletToken } from "@/redux/features/walletSlice";
import { useAppSelector } from "@/redux/hooks";
import { formatNumber } from "@/utils/number-format";

const WALLET_ASSETS_REFRESH_INTERVAL_MS = 15_000;
const USER_IDLE_TIMEOUT_MS = 2 * 60 * 1000;
const MAX_IDLE_REFRESHES = 6;
const MAX_OPEN_POLLING_WINDOW_MS = 20 * 60 * 1000;

type WalletAssetsResponse = {
  totalUsdAmount?: number;
  walletTokens?: WalletToken[];
};

const useWalletAssetsSync = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const dispatch = useDispatch();
  const wallet = useAppSelector((state) => state.wallet);
  const walletAddress = wallet.walletAddress;
  const queryEnabled = enabled && Boolean(walletAddress);
  const [isOnline, setIsOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [isPageVisible, setIsPageVisible] = useState(
    typeof document === "undefined" ? true : document.visibilityState === "visible"
  );
  const [isIdle, setIsIdle] = useState(false);
  const [idleRefreshCount, setIdleRefreshCount] = useState(0);
  const [isPollingWindowExpired, setIsPollingWindowExpired] = useState(false);
  const lastCountedUpdateAtRef = useRef(0);
  const shouldAllowPolling =
    queryEnabled &&
    isOnline &&
    isPageVisible &&
    !isPollingWindowExpired &&
    (!isIdle || idleRefreshCount < MAX_IDLE_REFRESHES);

  useIdleTimer({
    disabled: !queryEnabled,
    timeout: USER_IDLE_TIMEOUT_MS,
    debounce: 500,
    onIdle: () => setIsIdle(true),
    onActive: () => {
      setIsIdle(false);
      setIdleRefreshCount(0);
    },
  });

  useEffect(() => {
    if (!queryEnabled) return;

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleVisibilityChange = () => {
      const visible = document.visibilityState === "visible";
      setIsPageVisible(visible);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryEnabled]);

  useEffect(() => {
    if (!queryEnabled) {
      setIsPollingWindowExpired(false);

      return;
    }

    setIsPollingWindowExpired(false);
    const timer = setTimeout(() => {
      setIsPollingWindowExpired(true);
    }, MAX_OPEN_POLLING_WINDOW_MS);

    return () => clearTimeout(timer);
  }, [queryEnabled]);

  const query = useQuery({
    queryKey: ["wallet-assets", walletAddress, wallet.activeChainType],
    enabled: queryEnabled,
    staleTime: WALLET_ASSETS_REFRESH_INTERVAL_MS,
    gcTime: 5 * 60 * 1000,
    refetchInterval: shouldAllowPolling ? WALLET_ASSETS_REFRESH_INTERVAL_MS : false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchIntervalInBackground: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/wallet/assets/${walletAddress}`,
        { signal }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch wallet assets: ${response.status}`);
      }

      return (await response.json()) as WalletAssetsResponse;
    },
  });

  useEffect(() => {
    if (!isIdle) return;
    if (!query.isSuccess) return;
    if (query.dataUpdatedAt <= 0) return;
    if (query.dataUpdatedAt === lastCountedUpdateAtRef.current) return;

    lastCountedUpdateAtRef.current = query.dataUpdatedAt;
    setIdleRefreshCount((count) => count + 1);
  }, [isIdle, query.dataUpdatedAt, query.isSuccess]);

  useEffect(() => {
    if (!query.data) return;

    dispatch(setBalance(formatNumber(query.data?.totalUsdAmount ?? 0)));
    dispatch(setWalletAssets(query.data?.walletTokens ?? []));
  }, [dispatch, query.data]);

  // Without this, a failed first load would leave the previous account's assets on screen.
  useEffect(() => {
    if (!query.isLoadingError) return;

    dispatch(setBalance(formatNumber(0)));
    dispatch(setWalletAssets([]));
  }, [dispatch, query.isLoadingError]);

  return {
    isInitialLoading: query.isLoading && !query.data,
    isFetching: query.isFetching,
    isError: query.isError,
  };
};

export default useWalletAssetsSync;
