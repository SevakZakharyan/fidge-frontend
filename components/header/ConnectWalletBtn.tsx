"use client";

import "@/styles/components/header/wallet-btn.css";
import { AnimatePresence } from "framer-motion";
import { useRef, useState } from "react";

import WalletOptionsList from "@/components/modals/WalletOptionsList";
import MobilePopupContainer from "@/components/popups/MobilePopupContainer";
import useOutsideClick from "@/hooks/useOutsideClick";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import { useAppSelector } from "@/redux/hooks";
import { useConnectWallet } from "@/hooks/useConnectWallet";
import ConnectedWallet from "@/components/header/ConnectedWallet";
import { useTranslations } from "next-intl";

import "@reown/appkit-wallet-button/react";

const ConnectWalletBtn = ({ compactMobile = false }: { compactMobile?: boolean }) => {
  const screenWidth = useScreenWidth();
  const isCompact = compactMobile && screenWidth > 0 && screenWidth <= MOBILE_MAX_WIDTH;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const t = useTranslations("");

  const [openModal, setOpenModal] = useState<boolean>(false);
  const wallet = useAppSelector((state) => state.wallet);
  const modalRef = useRef<HTMLDivElement>(null);

  const connectWallet = useConnectWallet(() => setOpenModal(false));

  // The mobile sheet handles outside clicks itself. Doing it here too would close the sheet before
  // a tap on an option registers.
  useOutsideClick(
    [modalRef, buttonRef],
    () => setOpenModal(false),
    openModal && screenWidth > MOBILE_MAX_WIDTH
  );

  return (
    <div className="relative h-full">
      {!wallet.walletAddress ? (
        <button
          className={
            isCompact
              ? "wallet-btn h-11 min-w-[60px] justify-center"
              : "wallet-btn h-full gap-1.5 px-3 py-2 sm:gap-3 sm:px-6 sm:py-3"
          }
          ref={buttonRef}
          onClick={() => setOpenModal(!openModal)}
        >
          {!isCompact && (
            <div>
              <span className="wallet-btn-txt sm:block hidden">{t("wallet.smallBtnConnect")}</span>
              <span className="wallet-btn-txt sm:hidden block">{t("Connect")}</span>
            </div>
          )}

          <div className="wallet-icon-container">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width={isCompact ? "28" : "24"}
              height={isCompact ? "28" : "24"}
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M7 4.25C6.75575 4.25 6.52398 4.26744 6.30404 4.30128L6.28339 4.30416C5.17606 4.44312 4.30559 4.91721 3.70955 5.61651C3.11197 6.31761 2.75 7.29286 2.75 8.5V15.5C2.75 16.8296 3.18991 17.8793 3.90533 18.5947C4.62075 19.3101 5.67044 19.75 7 19.75H16C17.3296 19.75 18.3793 19.3101 19.0947 18.5947C19.8101 17.8793 20.25 16.8296 20.25 15.5V14.7999H19.0399C17.6303 14.7999 16.2623 13.7691 16.133 12.2466C16.0522 11.3845 16.3804 10.579 16.9492 10.0199C17.4609 9.49801 18.1624 9.19994 18.92 9.19994H20.25V8.5C20.25 7.2847 19.8817 6.30336 19.2747 5.59999C18.6691 4.89822 17.7851 4.42541 16.6634 4.29497C16.6511 4.29354 16.6389 4.29182 16.6267 4.28979C16.4468 4.2598 16.2445 4.25 16 4.25H7ZM20.9828 10.6999H18.92C18.5609 10.6999 18.245 10.8392 18.0173 11.0731L18.0038 11.0866C17.7378 11.3462 17.5892 11.716 17.6266 12.1088L17.6275 12.1176L17.6274 12.1176C17.6803 12.7526 18.2908 13.2999 19.0399 13.2999H20.9828C21.1445 13.2895 21.25 13.1631 21.25 13.03V10.9699C21.25 10.8368 21.1444 10.7104 20.9828 10.6999ZM21.75 14.62V15.5C21.75 17.1704 21.1899 18.6207 20.1553 19.6553C19.1207 20.6899 17.6704 21.25 16 21.25H7C5.32956 21.25 3.87925 20.6899 2.84467 19.6553C1.81009 18.6207 1.25 17.1704 1.25 15.5V8.5C1.25 6.98713 1.70803 5.65239 2.56796 4.64349C3.42737 3.63519 4.64812 2.9999 6.08633 2.81714C6.38312 2.77204 6.68789 2.75 7 2.75H16C16.2697 2.75 16.5608 2.75976 16.8545 2.80711C18.305 2.97975 19.5395 3.6109 20.4103 4.62C21.2833 5.63163 21.75 6.9753 21.75 8.5V9.37987C22.3408 9.66688 22.75 10.2671 22.75 10.9699V13.03C22.75 13.7328 22.3408 14.333 21.75 14.62ZM6.25 8.99999C6.25 8.58578 6.58579 8.24999 7 8.24999H13C13.4142 8.24999 13.75 8.58578 13.75 8.99999C13.75 9.4142 13.4142 9.74999 13 9.74999H7C6.58579 9.74999 6.25 9.4142 6.25 8.99999Z"
                fill="#F7F5FD"
              />
            </svg>
          </div>
        </button>
      ) : (
        <ConnectedWallet
          walletAddress={wallet.walletAddress}
          buttonRef={buttonRef}
          isCompact={isCompact}
        />
      )}

      {screenWidth <= MOBILE_MAX_WIDTH && openModal && (
        <AnimatePresence>
          <MobilePopupContainer
            onClose={() => {
              setOpenModal(false);
            }}
            buttonRef={buttonRef}
          >
            <div className="text-left">
              <span className="pl-3 dark:text-[#ECF1F0] text-[#333755]">
                {t("wallet.connect.choose")}
              </span>
            </div>

            <div className="scroll-style-1 w-full mt-2 flex-1 min-h-0 overflow-y-auto flex flex-col gap-0.5">
              <WalletOptionsList
                onSelect={connectWallet}
                optionClassName="w-full shrink-0 flex items-center rounded-lg hover:dark:bg-[#23263c]"
              />
            </div>
          </MobilePopupContainer>
        </AnimatePresence>
      )}

      {screenWidth > MOBILE_MAX_WIDTH && openModal && (
        <div
          className="scroll-style-1 absolute right-0 top-[70px] w-[300px] max-h-[calc(100vh-160px)] overflow-y-auto px-2 py-4 dark:bg-[#1a1c2be0] bg-[#F7F5FD] rounded-xl shadow border border-[#8D6DE026] dark:border-[#FFFFFF0D] backdrop-blur-[100px]"
          ref={modalRef}
        >
          <div className="text-left">
            <span className="dark:text-[#ECF1F0] text-[#333755]">
              {t("wallet.connect.titleLower")}
            </span>
          </div>

          <div className="w-full mt-1 h-[1px] bg-[#5b5b6d78] rounded-xl"></div>

          <div className="w-full mt-2 flex flex-col gap-0.5">
            <WalletOptionsList onSelect={connectWallet} />
          </div>
        </div>
      )}
    </div>
  );
};

export default ConnectWalletBtn;
