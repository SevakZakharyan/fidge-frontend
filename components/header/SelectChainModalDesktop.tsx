import React from "react";

import useOutsideClick from "@/hooks/useOutsideClick";

const SelectChainModalDesktop = ({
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
    <div className="s-chain-c-modal" ref={modalRef}>
      {children}
    </div>
  );
};

export default SelectChainModalDesktop;
