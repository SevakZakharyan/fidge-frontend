"use client";

import "@/styles/components/footer.css";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

import FooterLinks from "@/components/links/FooterLinks";
import { useTranslations } from "next-intl";

const Footer = () => {
  const path = usePathname();
  const t = useTranslations("Footer");
  const demoText = useTranslations("Demo");

  if (path === "/swap" || path === "/send") {
    return null;
  }

  const isHomePage = path === "/";

  const renderLogo = () => (
    <Link href="/">
      <div className="flex items-center justify-center gap-2">
        <div className="block dark:hidden w-[108px] h-[24px]">
          <div className="flex items-center ">
            <Image
              src="/logo-black.svg"
              alt="Fidge Logo"
              className="mr-2"
              width={24}
              height={24}
              priority
            />
            <span className="text-2xl font-bold text-[#292C44] font-['Inter']">Fi</span>
            <span className="text-2xl font-bold text-[#5C2FD3] font-['Inter']">DGE</span>
          </div>
        </div>
        <div className="hidden dark:block w-[108px] h-[24px]">
          <div className="flex items-center ">
            <Image
              src="/logo-white.svg"
              alt="Fidge Logo"
              className="mr-2"
              width={24}
              height={24}
              priority
            />
            <span className="text-2xl font-bold text-[#ebebee] font-['Inter']">FiDGE</span>
          </div>
        </div>
      </div>
    </Link>
  );

  const renderLinks = () => (
    <div className="flex gap-8 fl-links justify-between md:justify-normal">
      <Link href="/blog">Blog</Link>
      <Link href="/about-fidge">{t("about")}</Link>
      <Link href="/terms-of-service">{t("terms")}</Link>
      <Link href="/privacy-policy">{t("privacy")}</Link>
      <Link
        href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@fidge.net"}?subject=Contact from Fidge`}
      >
        {t("contact")}
      </Link>
    </div>
  );

  return (
    <>
      {/* Mobile Footer */}
      <footer className="w-full block lg:hidden">
        <div className={`footer-container ${isHomePage ? "min-h[200]" : "min-h[80]"}`}>
          {isHomePage && (
            <div className="flex flex-col justify-between py-6 px-4 gap-12">
              <div className="flex justify-between items-center md:flex-row flex-col gap-9">
                {renderLinks()}
                <div className="flex gap-4 md:w-auto w-full justify-between md:justify-normal">
                  <FooterLinks />
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col items-center mx-4 py-6 px-4 gap-6 border-t border-[#E7E0F8] dark:border-[#1C0E3F] rounded">
            {renderLogo()}
            <div></div>
          </div>
        </div>
      </footer>

      {/* Desktop Footer */}
      <footer className="w-full hidden lg:block">
        <div className={`footer-container ${isHomePage ? "min-h[200]" : "min-h[80]"}`}>
          {isHomePage && (
            <div className="flex justify-between items-center px-20 pt-6 pb-8 gap-6">
              <p className="text-[#858799] dark:text-[#5C5F77] text-sm">
                {demoText("description")}
              </p>
              <div className="flex gap-4">
                <FooterLinks />
              </div>
            </div>
          )}

          <div className="flex justify-between xl:grid xl:grid-cols-[1fr_auto_minmax(max-content,1fr)] items-end mx-20 pt-6 pb-8 gap-6 border-t border-[#E7E0F8] dark:border-[#1C0E3F] rounded">
            <div>
              <span className="text-[#858799] dark:text-[#5C5F77] text-xs">
                Fidge Network · {t("demo")}
              </span>
            </div>

            {renderLogo()}

            <div className="justify-self-end">{renderLinks()}</div>
          </div>
        </div>
      </footer>
    </>
  );
};

export default Footer;
