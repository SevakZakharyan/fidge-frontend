import React, { useRef } from "react";
import ReactDom from "react-dom";
import useOutsideClick from "@/hooks/useOutsideClick";

import "@/styles/components/modals/desktop-base-modal.css";

const AppDesktopCenteredModal = ({
  children,
  closeModalEvent,
}: {
  children: React.ReactNode;
  closeModalEvent: () => void;
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useOutsideClick([modalRef], () => closeModalEvent(), true);

  return ReactDom.createPortal(
    <div className="db-modal-overlay" onClick={(event) => event.stopPropagation()}>
      <div className="db-modal mt-2" ref={modalRef}>
        {children}
      </div>
    </div>,
    document.body
  );
};

export default AppDesktopCenteredModal;
