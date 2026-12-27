"use client";

import "@/styles/components/demo-mode.css";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { resetDemoData } from "@/demo/state";
import useOutsideClick from "@/hooks/useOutsideClick";

const DemoBadge = () => {
  const t = useTranslations("Demo");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useOutsideClick([containerRef], () => setIsOpen(false), isOpen);

  return (
    <div className="demo-badge" ref={containerRef}>
      {isOpen && (
        <div className="demo-panel" id="demo-panel">
          <p className="demo-panel__title">{t("title")}</p>
          <p className="demo-panel__text">{t("description")}</p>
          <button type="button" className="demo-btn demo-btn--primary" onClick={resetDemoData}>
            {t("reset")}
          </button>
          <p className="demo-panel__hint">{t("resetHint")}</p>
          <Link
            href="/terms-of-service"
            className="demo-panel__link"
            onClick={() => setIsOpen(false)}
          >
            {t("disclaimer")}
          </Link>
        </div>
      )}

      <button
        type="button"
        className="demo-badge__chip"
        aria-expanded={isOpen}
        aria-controls="demo-panel"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="demo-badge__dot" aria-hidden />
        {t("badge")}
      </button>
    </div>
  );
};

export default DemoBadge;
