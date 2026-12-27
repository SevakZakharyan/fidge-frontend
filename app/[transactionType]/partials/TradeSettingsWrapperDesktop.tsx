import React, { useRef } from "react";
import useOutsideClick from "@/hooks/useOutsideClick";

const TradeSettingsWrapperDesktop = ({
  children,
  buttonRef,
  closeModalEvent,
}: {
  children: React.ReactNode;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  closeModalEvent: () => void;
}) => {
  const modalWrapper = useRef<HTMLDivElement>(null);
  useOutsideClick([modalWrapper, buttonRef], closeModalEvent, true);

  return <div ref={modalWrapper}>{children}</div>;
};

export default TradeSettingsWrapperDesktop;
