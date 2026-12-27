"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";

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

export default function NavLogoMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("nav");
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const scheduleClose = useCallback(() => {
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  }, []);

  const screenWidth = useScreenWidth();

  const cancelClose = useCallback(() => {
    if (screenWidth > 0 && screenWidth <= MOBILE_MAX_WIDTH) return;
    clearTimeout(closeTimer.current);
    setOpen(true);
  }, [screenWidth]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  return (
    <div className="nav-logo-menu" onMouseEnter={cancelClose} onMouseLeave={scheduleClose}>
      {/* ── Logo — click still navigates to "/" ────────────────────────── */}
      <Link href="/" className="nav-logo-link">
        {/* Desktop: full wordmark */}
        <div className="hidden sm:flex items-center">
          <div className="block dark:hidden flex items-center">
            <Image
              src="/logo-black.svg"
              alt="Fidge Logo"
              className="mr-2"
              width={35}
              height={35}
              priority
            />
            <span className="text-2xl font-bold text-[#292C44] font-inter">Fi</span>
            <span className="text-2xl font-bold text-[#5C2FD3] font-inter">DGE</span>
          </div>
          <div className="hidden dark:flex items-center">
            <Image
              src="/logo-white.svg"
              alt="Fidge Logo"
              className="mr-2"
              width={35}
              height={35}
              priority
            />
            <span className="text-2xl font-bold text-[#ebebee] font-inter">FiDGE</span>
          </div>
        </div>
        {/* Mobile: icon only */}
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          className="sm:hidden block dark:text-white text-[#292C44]"
          fill="currentColor"
        >
          <path d="M23.2421 6.34141L23.25 6.33164L19.4825 2.625L15.707 6.34141H6.24646L11.999 12.001H17.4895L23.2421 6.34141Z" />
          <path d="M0.75794 17.6605L0.75 17.6703L4.51754 21.375L8.29301 17.6605H17.7535L11.999 12.001L6.51048 12.001L0.75794 17.6605Z" />
        </svg>
      </Link>

      {/* ── Chevron indicator — desktop only, not inside the link ──────── */}
      <div
        className={`nav-logo-chevron hidden lg:flex${open ? " nav-logo-chevron--open" : ""}`}
        aria-hidden
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path
            d="M2 4L6 8L10 4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* ── Dropdown — also hoverable so it stays open ─────────────────── */}
      {open && (
        <div
          className="nav-menu-dropdown"
          role="menu"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        >
          <div className="nav-menu-grid">
            {NAV_ITEMS.map(({ href, key, Icon }) => {
              const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);

              return (
                <Link
                  key={href}
                  href={href}
                  className={`nav-menu-item${isActive ? " nav-menu-item--active" : ""}`}
                  role="menuitem"
                >
                  <div className="nav-menu-item-icon">
                    <Icon />
                  </div>
                  <div className="nav-menu-item-text">
                    <span className="nav-menu-item-title">{t(key)}</span>
                    <span className="nav-menu-item-desc">{t(`${key}Desc`)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
