"use client";

import { AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import MobilePopupContainer from "@/components/popups/MobilePopupContainer";

function GridIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <circle cx="4" cy="4" r="1.6" fill="currentColor" />
      <circle cx="9" cy="4" r="1.6" fill="currentColor" />
      <circle cx="14" cy="4" r="1.6" fill="currentColor" />
      <circle cx="4" cy="9" r="1.6" fill="currentColor" />
      <circle cx="9" cy="9" r="1.6" fill="currentColor" />
      <circle cx="14" cy="9" r="1.6" fill="currentColor" />
      <circle cx="4" cy="14" r="1.6" fill="currentColor" />
      <circle cx="9" cy="14" r="1.6" fill="currentColor" />
      <circle cx="14" cy="14" r="1.6" fill="currentColor" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M2.25 8.5L9 2.25L15.75 8.5V15.75H11.25V11.25H6.75V15.75H2.25V8.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function SwapIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M13 3.5L16 6.5L13 9.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M16 6.5H5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M5 8.5L2 11.5L5 14.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M2 11.5H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M15.5 2.5L2.5 8.5L8 10.5L10 16L15.5 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M8 10.5L15.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function BlogIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <rect
        x="2.25"
        y="2.25"
        width="13.5"
        height="13.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M5 7H13M5 10H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function AboutIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <circle cx="9" cy="9" r="6.75" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 8V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="9" cy="5.75" r="0.875" fill="currentColor" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/", key: "home", Icon: HomeIcon },
  { href: "/swap", key: "swap", Icon: SwapIcon },
  { href: "/send", key: "send", Icon: SendIcon },
  { href: "/blog", key: "blog", Icon: BlogIcon },
  { href: "/about-fidge", key: "about", Icon: AboutIcon },
] as const;

const MobileNavMenu = () => {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        className="mnm-trigger"
      >
        <GridIcon />
      </button>

      <AnimatePresence>
        {open && (
          <MobilePopupContainer onClose={() => setOpen(false)} buttonRef={btnRef}>
            <div className="mnm-list">
              {NAV_ITEMS.map(({ href, key, Icon }) => {
                const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);

                return (
                  <Link
                    key={href}
                    href={href}
                    className={`mnm-item${isActive ? " mnm-item--active" : ""}`}
                    onClick={() => setOpen(false)}
                  >
                    <div className="mnm-icon">
                      <Icon />
                    </div>
                    <div className="mnm-text">
                      <span className="mnm-title">{t(key)}</span>
                      <span className="mnm-desc">{t(`${key}Desc`)}</span>
                    </div>
                    {isActive && <div className="mnm-dot" aria-hidden />}
                  </Link>
                );
              })}
            </div>
          </MobilePopupContainer>
        )}
      </AnimatePresence>
    </>
  );
};

export default MobileNavMenu;
