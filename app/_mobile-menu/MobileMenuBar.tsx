import { AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useRef, useState } from "react";

import MobileMenuBarContent from "@/app/_mobile-menu/MobileMenuBarContent";
import MobilePopupContainer from "@/components/popups/MobilePopupContainer";
import LanguagesList from "@/app/_settings/LanguagesList";
import MobileMenuIcon from "@/public/icons/common/m-menu-button.svg";

const MobileMenuBar = () => {
  const [isMenuOpened, setIsMenuOpened] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [modalContent, setModalContent] = useState<"main" | "language">("main");

  return (
    <>
      {/* Menu Button in Header */}
      <div className="flex items-center">
        <button
          ref={menuButtonRef}
          onClick={() => {
            setIsMenuOpened(!isMenuOpened);
            setModalContent("main");
          }}
          aria-label="Open settings"
        >
          <Image src={MobileMenuIcon} width={24} height={24} alt="Settings" />
        </button>
      </div>

      <AnimatePresence>
        {isMenuOpened && (
          <MobilePopupContainer
            onClose={() => {
              setIsMenuOpened(false);
              setModalContent("main");
            }}
            buttonRef={menuButtonRef}
          >
            {modalContent === "main" && (
              <MobileMenuBarContent onSelectLanguage={() => setModalContent("language")} />
            )}
            {modalContent === "language" && (
              <LanguagesList onGoBack={() => setModalContent("main")} />
            )}
          </MobilePopupContainer>
        )}
      </AnimatePresence>
    </>
  );
};

export default MobileMenuBar;
