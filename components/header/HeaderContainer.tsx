"use client";

import { Chain } from "@/shared";
import { usePathname } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useDispatch } from "react-redux";

import HeaderActions from "@/app/_home/HeaderActions";
import MobileNavMenu from "@/app/_mobile-menu/MobileNavMenu";
import LaunchAppBtn from "@/components/buttons/LaunchAppBtn";
import ConnectWalletBtn from "@/components/header/ConnectWalletBtn";
import NavLogoMenu from "@/components/header/NavLogoMenu";
import SelectChainBtn from "@/components/header/SelectChainBtn";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import { setChains } from "@/redux/features/chainsSlice";

const HeaderContainer = ({ chains }: { chains: Chain[] }) => {
  const pathName = usePathname();
  const screenWidth = useScreenWidth();
  const dispatch = useDispatch();

  useEffect(() => {
    const chainsMap: Record<string, Chain> = {};
    chains.forEach((item) => {
      chainsMap[item.chainLocalId] = item;
    });

    dispatch(setChains(chainsMap));
  }, [dispatch, chains]);

  const isTransactionsPage = pathName === "/swap" || pathName === "/send";
  const isMobile = screenWidth > 0 && screenWidth <= MOBILE_MAX_WIDTH;
  const isCompact = isTransactionsPage && isMobile;

  return (
    <div className="header-container gap-2">
      <div className="flex items-center gap-1">
        <NavLogoMenu />
        <div className="lg:hidden">
          <MobileNavMenu />
        </div>
      </div>

      <div className="flex items-center h-full gap-1.5 sm:gap-4">
        {isTransactionsPage && (
          <div className={`flex items-center gap-1.5 ${isCompact ? "mr-3" : ""}`}>
            <div data-tour="swap-network">
              <SelectChainBtn chains={chains} compactMobile={isCompact} />
            </div>
            <ConnectWalletBtn compactMobile={isCompact} />
          </div>
        )}
        {!isTransactionsPage && (
          <div className="min-w-0 flex-shrink">
            <LaunchAppBtn mobile={screenWidth <= MOBILE_MAX_WIDTH} />
          </div>
        )}
        <Suspense fallback={null}>
          <HeaderActions />
        </Suspense>
      </div>
    </div>
  );
};

export default HeaderContainer;
