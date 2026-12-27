"use client";
import "@/styles/components/buttons/launch-app-btn.css";
import Link from "next/link";
import React from "react";
import { useTranslations } from "next-intl";

interface LaunchAppBtnProps {
  withIcon?: boolean;
  mobile?: boolean;
}

const LaunchAppBtn = ({ withIcon = false, mobile = false }: LaunchAppBtnProps) => {
  const t = useTranslations("");

  return (
    <Link href="/swap" className={`launch-app-btn ${mobile ? "launch-app-btn-mobile-h" : ""}`}>
      <span className={`launch-app-btn-label ${mobile && "launch-app-btn-label-mobile-h"}`}>
        {t("launch.app")}
      </span>
      {withIcon && <div className="launch-app-btn-icon"></div>}
    </Link>
  );
};

export default LaunchAppBtn;
