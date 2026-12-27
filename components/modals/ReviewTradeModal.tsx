import React from "react";
import ReactDom from "react-dom";

import CloseIcon from "@/components/icons/CloseIcon";

const ReviewTradeModal = ({
  title,
  closeModalEvent,
  children,
}: {
  title: string;
  closeModalEvent: () => void;
  children: React.ReactNode;
}) => {
  return ReactDom.createPortal(
    <div className="cm-modal-overlay" onClick={(event) => event.stopPropagation()}>
      <div className="cm-modal cm-modal--review mt-2">
        <div className="w-full p-8 flex flex-col flex-1 h-full relative">
          <div className="cm-title-s">
            <div>
              <span className="cm-title">{title}</span>
            </div>

            <div>
              <button
                onClick={closeModalEvent}
                aria-label="Close modal"
                className="text-[#858799] dark:text-[#ECF1F0]"
              >
                <CloseIcon />
              </button>
            </div>
          </div>

          <div className="modal-content">{children}</div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ReviewTradeModal;
