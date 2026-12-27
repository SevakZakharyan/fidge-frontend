"use client";

import { useInAppBrowserConnect } from "@/hooks/useInAppBrowserConnect";
import { useWalletSessionSync } from "@/hooks/useWalletSessionSync";

const WalletSessionSync = () => {
  useWalletSessionSync();
  useInAppBrowserConnect();

  return null;
};

export default WalletSessionSync;
