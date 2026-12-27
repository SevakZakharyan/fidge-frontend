import React from "react";

import useOutsideClick from "@/hooks/useOutsideClick";
import "@/styles/components/modals/popover-modal.css";

const PopoverModal = ({
  buttonRef,
  closeModalEvent,
  children,
}: {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  closeModalEvent: () => void;
  children: React.ReactNode;
}) => {
  const modalRef = React.useRef<HTMLDivElement>(null);
  useOutsideClick([modalRef, buttonRef], closeModalEvent, true);

  return (
    <div className="app-popover-modal" ref={modalRef}>
      {children}
    </div>
  );
};

export default PopoverModal;
