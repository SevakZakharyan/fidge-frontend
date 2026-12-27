import { useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import AppDesktopCenteredModal from "@/components/modals/AppDesktopCenteredModal";
import MobilePopupContainer from "@/components/popups/MobilePopupContainer";
import WalletOptionsList from "@/components/modals/WalletOptionsList";
import { useConnectWallet } from "@/hooks/useConnectWallet";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import { useTranslations } from "next-intl";

const ConnectWalletBtn = () => {
  const [openModal, setOpenModal] = useState<boolean>(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const screenWidth = useScreenWidth();
  // Below this width, use the native bottom sheet (touch-friendly, scrolls) instead of the
  // centered desktop modal, whose `vh` centering pushed the lower wallets past the fold on phones.
  const isMobileLayout = screenWidth > 0 && screenWidth <= MOBILE_MAX_WIDTH;
  const t = useTranslations("wallet");

  const connectWallet = useConnectWallet(() => setOpenModal(false));

  return (
    <>
      {openModal && isMobileLayout && (
        <AnimatePresence>
          <MobilePopupContainer onClose={() => setOpenModal(false)} buttonRef={buttonRef}>
            <div className="text-left pb-2">
              <span className="dark:text-[#ECF1F0] text-[#333755] font-inter font-semibold text-lg">
                {t("connect.title")}
              </span>
            </div>

            <div className="scroll-style-1 w-full flex-1 min-h-0 overflow-y-auto flex flex-col gap-0.5">
              <WalletOptionsList onSelect={connectWallet} />
            </div>
          </MobilePopupContainer>
        </AnimatePresence>
      )}

      {openModal && !isMobileLayout && (
        <AppDesktopCenteredModal closeModalEvent={() => setOpenModal(false)}>
          <div className="scroll-style-1 w-[350px] max-h-[65vh] overflow-y-auto p-1">
            <div className="text-left pl-2">
              <span className="dark:text-[#ECF1F0] text-[#333755]">{t("connect.title")}</span>
            </div>

            <div className="w-full mt-1 h-[1px] bg-[#5b5b6d78] rounded-xl"></div>

            <div className="w-full mt-2 flex flex-col gap-0.5">
              <WalletOptionsList onSelect={connectWallet} />
            </div>
          </div>
        </AppDesktopCenteredModal>
      )}
      <button
        ref={buttonRef}
        className="sw-connect-wallet"
        onClick={() => setOpenModal(!openModal)}
      >
        {t("connect.title")}
      </button>
    </>
  );
};

export default ConnectWalletBtn;
