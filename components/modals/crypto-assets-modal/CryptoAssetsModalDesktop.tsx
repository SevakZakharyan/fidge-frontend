import React, { useEffect } from "react";
import ReactDom from "react-dom";

const CryptoAssetsModalDesktop = ({
  children,
  closeModalEvent,
}: {
  children: React.ReactNode;
  closeModalEvent: () => void;
}) => {
  /**
   * Clicks outside are not used to close this dialog, because wallet dialogs and toasts sit above
   * it and would count as outside. The backdrop and Escape close it.
   */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeModalEvent();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [closeModalEvent]);

  return ReactDom.createPortal(
    <div
      className="cm-modal-overlay"
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          closeModalEvent();
        }
      }}
    >
      <div className="cm-modal mt-2">{children}</div>
    </div>,
    document.body
  );
};

export default CryptoAssetsModalDesktop;
