import { AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { type RefObject, useState } from "react";

import type { WalletPanelProps } from "@/components/header/connected-wallet/wallet-panel-props";
import WalletPanelDesktop from "@/components/header/connected-wallet/WalletPanelDesktop";
import WalletPanelMobile from "@/components/header/connected-wallet/WalletPanelMobile";
import type { WalletTab } from "@/components/header/connected-wallet/WalletTabs";
import WalletAssets from "@/components/header/WalletAssets";
import WalletHistory from "@/components/header/WalletHistory";
import PopoverModal from "@/components/modals/PopoverModal";
import MobilePopupContainer from "@/components/popups/MobilePopupContainer";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import useWalletAssetsSync from "@/hooks/useWalletAssetsSync";
import useWalletConnection from "@/hooks/useWalletConnection";
import type { ChainType } from "@/redux/features/walletSlice";
import { useAppSelector, useAppStore } from "@/redux/hooks";
import { disconnectWallet } from "@/services/wallets/wallet-session";
import { shortenAddress } from "@/utils/shorten-address";

interface ConnectedWalletProps {
  walletAddress: string;
  buttonRef: RefObject<HTMLButtonElement | null>;
  /** Shows only the wallet icon. */
  isCompact: boolean;
}

/** The header button of a connected wallet, and the panel it opens. */
const ConnectedWallet = ({ walletAddress, buttonRef, isCompact }: ConnectedWalletProps) => {
  const t = useTranslations();
  const store = useAppStore();
  const { balance, accounts, activeChainType } = useAppSelector((state) => state.wallet);
  const { switchChainType } = useWalletConnection();
  const { isInitialLoading: areAssetsLoading } = useWalletAssetsSync({ enabled: true });
  const isMobile = useScreenWidth() <= MOBILE_MAX_WIDTH;
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<WalletTab>("assets");

  const close = () => setIsOpen(false);

  const selectChainType = (chainType: ChainType) => {
    if (chainType !== activeChainType) void switchChainType(chainType);
  };

  const disconnect = () => {
    disconnectWallet(store);
    close();
  };

  const panelProps: WalletPanelProps = {
    address: walletAddress,
    balance,
    accounts,
    activeChainType,
    activeTab,
    onTabChange: setActiveTab,
    onSelectChainType: selectChainType,
    onDisconnect: disconnect,
    children:
      activeTab === "assets" ? (
        <WalletAssets isInitialLoading={areAssetsLoading} />
      ) : (
        <WalletHistory />
      ),
  };

  return (
    <div className="relative">
      <button
        className={
          isCompact
            ? "flex h-11 min-w-[60px] max-w-[60px] items-center justify-center rounded-lg border border-[#DED5F6] bg-[#F7F2FF] transition-colors hover:bg-[#EFEAFB] dark:border-[#221445] dark:bg-[#120A2B] dark:hover:bg-[#1A103A]"
            : "flex h-[44px] max-w-[148px] items-center gap-1 rounded-lg border border-[#DED5F6] bg-[#F7F2FF] px-2.5 py-1.5 transition-colors hover:bg-[#EFEAFB] dark:border-[#221445] dark:bg-[#120A2B] dark:hover:bg-[#1A103A] sm:h-[48px] sm:max-w-[240px] sm:gap-2 sm:px-4 sm:py-2"
        }
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <Image
            src="/icons/user-wallet.svg"
            width={isCompact ? 28 : 26}
            height={isCompact ? 28 : 26}
            alt="User wallet"
            className="sm:w-8 sm:h-8"
          />
        </div>

        {!isCompact && (
          <>
            <div className="min-w-0 flex-1 text-left">
              <span className="block truncate font-inter text-sm font-medium text-[#5C2FD3] dark:text-[#EFEAFB] sm:text-base">
                {shortenAddress(walletAddress)}
              </span>
            </div>
            <div className="shrink-0">
              <Image
                src="/icons/common/down-arrow-dark.svg"
                width={20}
                height={20}
                alt="Open wallet details"
                className="sm:w-6 sm:h-6"
              />
            </div>
          </>
        )}
      </button>

      {isOpen && isMobile && (
        <AnimatePresence>
          <MobilePopupContainer onClose={close} buttonRef={buttonRef}>
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
              <div className="shrink-0 pb-3">
                <span className="dark:text-[#ECF1F0] text-[#333755] font-semibold font-inter text-lg">
                  {t("network.select")}
                </span>
              </div>

              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <WalletPanelMobile {...panelProps} />
              </div>
            </div>
          </MobilePopupContainer>
        </AnimatePresence>
      )}

      {isOpen && !isMobile && (
        <PopoverModal buttonRef={buttonRef} closeModalEvent={close}>
          <WalletPanelDesktop {...panelProps} />
        </PopoverModal>
      )}
    </div>
  );
};

export default ConnectedWallet;
