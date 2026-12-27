"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useAppSelector } from "@/redux/hooks";

const TIPS = ["filterNetwork", "search", "select"];
const LAST_TIP = TIPS.length - 1;

/** Tips inside the token picker, shown when the swap tour asks for a token. */
const TokenModalGuide = () => {
  const t = useTranslations("swapGuide.tokenModal");
  const isTokenRequested = useAppSelector((state) => state.swapTour.requestedTokenSide !== null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const tip = TIPS[tipIndex];

  if (!isTokenRequested || isDismissed) return null;

  return (
    <div className="tmg-banner" role="status" aria-live="polite">
      <div className="tmg-dots" aria-hidden>
        {TIPS.map((id, index) => (
          <span key={id} className={`tmg-dot${index === tipIndex ? " tmg-dot--active" : ""}`} />
        ))}
      </div>

      <div className="tmg-content">
        <p className="tmg-title">{t(`steps.${tip}.title`)}</p>
        <p className="tmg-body">{t(`steps.${tip}.body`)}</p>
      </div>

      <div className="tmg-cue" aria-hidden>
        <span className="tmg-cue-label">{t(`steps.${tip}.cueLabel`)}</span>
        <span className="tmg-cue-arrow tmg-cue-arrow--down">↓</span>
      </div>

      <div className="tmg-actions">
        {tipIndex < LAST_TIP ? (
          <button type="button" className="tmg-btn-next" onClick={() => setTipIndex(tipIndex + 1)}>
            {t("nextTip")}
          </button>
        ) : (
          <button type="button" className="tmg-btn-got-it" onClick={() => setIsDismissed(true)}>
            {t("gotIt")}
          </button>
        )}
      </div>
    </div>
  );
};

export default TokenModalGuide;
