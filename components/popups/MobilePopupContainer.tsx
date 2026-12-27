import { motion, useDragControls, useReducedMotion } from "framer-motion";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactDom from "react-dom";

import "@/styles/components/popups/mobile-popup-container.css";
import useOutsideClick from "@/hooks/useOutsideClick";

const easeOut = [0.25, 0.1, 0.25, 1] as const;

type MobilePopupContainerProps = {
  children: React.ReactNode;
  onClose: () => void;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
  /** Fires once when the sheet entrance animation has finished (use to defer heavy content). */
  onEntranceAnimationComplete?: () => void;
};

const MobilePopupContainer = ({
  children,
  onClose,
  buttonRef,
  onEntranceAnimationComplete,
}: MobilePopupContainerProps) => {
  const portalRootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const [dragEnabled, setDragEnabled] = useState(false);
  const entranceNotifiedRef = useRef(false);

  /** Only the handle drags the sheet. Elsewhere a swipe has to scroll the list inside. */
  const startDragFromHandle = useCallback(
    (event: React.PointerEvent) => {
      if (dragEnabled) {
        dragControls.start(event);
      }
    },
    [dragEnabled, dragControls]
  );

  const notifyEntranceComplete = useCallback(() => {
    if (entranceNotifiedRef.current) {
      return;
    }

    entranceNotifiedRef.current = true;
    onEntranceAnimationComplete?.();
  }, [onEntranceAnimationComplete]);

  /** The sheet slides in without fading, because fading it over a long token list stutters. */
  const menuVariants = useMemo(() => {
    const instant = reduceMotion === true;

    return {
      hidden: { y: "100%" },
      visible: {
        y: 0,
        transition: instant ? { duration: 0 } : { duration: 0.36, ease: easeOut },
      },
      exit: {
        y: "100%",
        transition: instant ? { duration: 0 } : { duration: 0.28, ease: easeOut },
      },
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion === true) {
      setDragEnabled(true);
      notifyEntranceComplete();
    }
  }, [reduceMotion, notifyEntranceComplete]);

  /** The backdrop closes the sheet with its own click handler, so it does not count as outside. */
  useOutsideClick([...(buttonRef ? [buttonRef] : []), portalRootRef], onClose, true);

  return ReactDom.createPortal(
    <div ref={portalRootRef} onClick={(event) => event.stopPropagation()}>
      <motion.div
        className="fixed inset-0 dark:bg-[#0a0b11b3] bg-[#0a0b11b3] bg-opacity-50 z-40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion === true ? 0 : 0.18 }}
        onClick={onClose}
      />

      <motion.div
        ref={containerRef}
        className="m-menu-bar-container z-50 fixed left-0 right-0 bottom-0 [transform:translateZ(0)]"
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={menuVariants}
        drag={dragEnabled ? "y" : false}
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 100 }}
        dragElastic={0.2}
        style={{ touchAction: "pan-y" }}
        onAnimationComplete={() => {
          if (reduceMotion !== true) {
            setDragEnabled(true);
          }

          notifyEntranceComplete();
        }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 50) {
            onClose();
          }
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex justify-center cursor-grab active:cursor-grabbing pb-4 pt-1"
          onPointerDown={startDragFromHandle}
          style={{ touchAction: "none" }}
        >
          <div className="w-16 h-1 rounded-sm dark:bg-[#292C44] bg-[#DED5F6]  flex items-center mt-2"></div>
        </div>

        <div className="m-menu-bar-container__body">{children}</div>
      </motion.div>
    </div>,
    document.body
  );
};

export default MobilePopupContainer;
