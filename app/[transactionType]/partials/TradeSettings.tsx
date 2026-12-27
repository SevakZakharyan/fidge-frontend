"use client";

import TradingDetails from "@/components/modals/TradingDetails";
import { useRef, useState } from "react";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import { AnimatePresence } from "framer-motion";
import MobilePopupContainer from "@/components/popups/MobilePopupContainer";
import TradeSettingsWrapperDesktop from "@/app/[transactionType]/partials/TradeSettingsWrapperDesktop";

const TradeSettings = () => {
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const screenWidth = useScreenWidth();
  const mobileBtnRef = useRef<HTMLButtonElement>(null);
  const settingBtnRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="relative">
      <button ref={settingBtnRef} onClick={() => setModalIsOpen(!modalIsOpen)}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
        >
          <path
            d="M16 18.8624C17.5817 18.8624 18.8638 17.5802 18.8638 15.9986C18.8638 14.4169 17.5817 13.1348 16 13.1348C14.4184 13.1348 13.1362 14.4169 13.1362 15.9986C13.1362 17.5802 14.4184 18.8624 16 18.8624Z"
            stroke="#5C5F77"
            strokeWidth="1.4319"
          />
          <path
            d="M17.685 6.64463C17.334 6.5 16.8893 6.5 15.9997 6.5C15.1101 6.5 14.6654 6.5 14.3145 6.64463C13.8467 6.83747 13.475 7.20735 13.2812 7.6729C13.1928 7.88542 13.1581 8.13258 13.1446 8.49309C13.1247 9.0229 12.8517 9.5133 12.3903 9.77838C11.9289 10.0435 11.3657 10.0336 10.8947 9.78582C10.5742 9.61723 10.3418 9.52349 10.1126 9.49347C9.6106 9.42769 9.10288 9.56308 8.70117 9.86984C8.39987 10.0999 8.17748 10.4833 7.73269 11.2499C7.28791 12.0166 7.06551 12.4 7.01594 12.7747C6.94985 13.2743 7.08589 13.7795 7.39414 14.1793C7.53483 14.3618 7.73257 14.5151 8.03946 14.707C8.49062 14.9892 8.7809 15.4698 8.78087 16C8.78085 16.5302 8.49057 17.0107 8.03945 17.2928C7.73252 17.4848 7.53476 17.6382 7.39405 17.8207C7.0858 18.2204 6.94976 18.7256 7.01585 19.2253C7.06542 19.5999 7.28781 19.9833 7.7326 20.75C8.17739 21.5166 8.39979 21.9001 8.70107 22.1301C9.10279 22.4368 9.6105 22.5722 10.1125 22.5065C10.3417 22.4764 10.5741 22.3827 10.8945 22.2141C11.3656 21.9664 11.9289 21.9565 12.3903 22.2216C12.8517 22.4867 13.1247 22.9771 13.1446 23.507C13.1582 23.8674 13.1928 24.1146 13.2812 24.3271C13.475 24.7926 13.8467 25.1626 14.3145 25.3554C14.6654 25.5 15.1101 25.5 15.9997 25.5C16.8893 25.5 17.334 25.5 17.685 25.3554C18.1527 25.1626 18.5244 24.7926 18.7181 24.3271C18.8066 24.1146 18.8413 23.8674 18.8548 23.5069C18.8747 22.9771 19.1477 22.4867 19.6091 22.2216C20.0704 21.9564 20.6337 21.9664 21.1048 22.2141C21.4253 22.3827 21.6576 22.4763 21.8867 22.5064C22.3888 22.5722 22.8965 22.4368 23.2982 22.1301C23.5995 21.9 23.8219 21.5167 24.2667 20.7499C24.7115 19.9833 24.9339 19.5999 24.9835 19.2253C25.0495 18.7256 24.9135 18.2203 24.6052 17.8206C24.4645 17.6381 24.2667 17.4847 23.9598 17.2928C23.5088 17.0107 23.2185 16.5301 23.2185 15.9999C23.2185 15.4697 23.5088 14.9893 23.9598 14.7072C24.2668 14.5152 24.4646 14.3619 24.6053 14.1793C24.9136 13.7796 25.0496 13.2743 24.9836 12.7747C24.934 12.4 24.7116 12.0167 24.2667 11.25C23.822 10.4833 23.5996 10.1 23.2983 9.86991C22.8966 9.56314 22.3889 9.42776 21.8868 9.49354C21.6577 9.52356 21.4254 9.61729 21.1048 9.78586C20.6338 10.0336 20.0705 10.0435 19.6091 9.77841C19.1477 9.51331 18.8747 9.02288 18.8548 8.49304C18.8413 8.13256 18.8066 7.88541 18.7181 7.6729C18.5244 7.20735 18.1527 6.83747 17.685 6.64463Z"
            stroke="#5C5F77"
            strokeWidth="1.4319"
          />
        </svg>
      </button>

      {screenWidth > MOBILE_MAX_WIDTH && (
        <div>
          {modalIsOpen && (
            <TradeSettingsWrapperDesktop
              buttonRef={settingBtnRef}
              closeModalEvent={() => setModalIsOpen(false)}
            >
              <TradingDetails onClose={() => setModalIsOpen(false)} />
            </TradeSettingsWrapperDesktop>
          )}
        </div>
      )}

      {screenWidth <= MOBILE_MAX_WIDTH && (
        <div>
          <AnimatePresence>
            {modalIsOpen && (
              <MobilePopupContainer onClose={() => setModalIsOpen(false)} buttonRef={mobileBtnRef}>
                <div className="w-full">
                  <TradingDetails onClose={() => setModalIsOpen(false)} />
                </div>
              </MobilePopupContainer>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default TradeSettings;
