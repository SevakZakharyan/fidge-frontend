"use client";

import "@/styles/components/guide/swap-guide.css";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

import { computeTourLayout, TOOLTIP_WIDTH, type TourLayout } from "@/components/guide/tour-layout";
import { TOUR_STEPS } from "@/components/guide/tour-steps";
import { setRequestedTokenSide } from "@/redux/features/swapTourSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";

const TOUR_SEEN_KEY = "fidge_swap_tour_v1";
const TOUR_START_DELAY_MS = 700;
const AUTO_ADVANCE_DELAY_MS = 400;
const LAST_STEP = TOUR_STEPS.length - 1;

const findTarget = (target: string): Element | null =>
  document.querySelector(`[data-tour="${target}"]`);

/** Covers the page around the spotlight, which itself stays clickable. */
const ClickShield = ({ spotlight }: { spotlight: NonNullable<TourLayout["spotlight"]> }) => {
  const { top, left, width, height } = spotlight;

  return (
    <>
      <div className="guide-zone" style={{ top: 0, left: 0, right: 0, height: top }} aria-hidden />
      <div className="guide-zone" style={{ top, left: 0, width: left, height }} aria-hidden />
      <div
        className="guide-zone"
        style={{ top, left: left + width, right: 0, height }}
        aria-hidden
      />
      <div
        className="guide-zone"
        style={{ top: top + height, left: 0, right: 0, bottom: 0 }}
        aria-hidden
      />
    </>
  );
};

/** The tour of the swap page, shown on the first visit. */
const SwapGuide = () => {
  const t = useTranslations("swapGuide");
  const dispatch = useAppDispatch();
  const [isVisible, setIsVisible] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [layout, setLayout] = useState<TourLayout | null>(null);
  const isTokenPickerOpen = useAppSelector((state) => state.swapTour.isTokenPickerOpen);
  const step = TOUR_STEPS[stepIndex];
  const hasPickedToken = useAppSelector((state) =>
    Boolean(step.picksToken && state.tradeAssets[step.picksToken].contractAddress)
  );

  const dismiss = useCallback(() => {
    localStorage.setItem(TOUR_SEEN_KEY, "1");
    setIsVisible(false);
  }, []);

  const goBack = useCallback(() => setStepIndex((index) => Math.max(0, index - 1)), []);

  const goNext = useCallback(() => {
    if (stepIndex === LAST_STEP) dismiss();
    else setStepIndex(stepIndex + 1);
  }, [dismiss, stepIndex]);

  useEffect(() => {
    if (localStorage.getItem(TOUR_SEEN_KEY)) return;

    const startTimer = setTimeout(() => setIsVisible(true), TOUR_START_DELAY_MS);

    return () => clearTimeout(startTimer);
  }, []);

  useEffect(() => {
    dispatch(setRequestedTokenSide((isVisible && step.picksToken) || null));

    return () => {
      dispatch(setRequestedTokenSide(null));
    };
  }, [dispatch, isVisible, step]);

  useLayoutEffect(() => {
    if (!isVisible) return;

    const updateLayout = () => {
      const target = step.target ? findTarget(step.target) : null;

      setLayout(
        computeTourLayout(target?.getBoundingClientRect() ?? null, step.placement ?? "bottom", {
          width: window.innerWidth,
          height: window.innerHeight,
        })
      );
    };

    updateLayout();
    window.addEventListener("resize", updateLayout);
    window.addEventListener("scroll", updateLayout, { passive: true });

    return () => {
      window.removeEventListener("resize", updateLayout);
      window.removeEventListener("scroll", updateLayout);
    };
  }, [isVisible, step]);

  useEffect(() => {
    if (!isVisible || !hasPickedToken) return;

    const advanceTimer = setTimeout(goNext, AUTO_ADVANCE_DELAY_MS);

    return () => clearTimeout(advanceTimer);
  }, [goNext, hasPickedToken, isVisible]);

  // The last step points at the main button, and using it ends the tour.
  useEffect(() => {
    if (!isVisible || stepIndex !== LAST_STEP || !step.target) return;

    const target = findTarget(step.target);
    target?.addEventListener("click", dismiss, { capture: true });

    return () => target?.removeEventListener("click", dismiss, { capture: true });
  }, [dismiss, isVisible, step, stepIndex]);

  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = ({ key }: KeyboardEvent) => {
      if (key === "Escape") dismiss();
      if (key === "ArrowRight") goNext();
      if (key === "ArrowLeft") goBack();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dismiss, goBack, goNext, isVisible]);

  // While the token picker is open, TokenModalGuide shows the tips inside it.
  const isPaused = isTokenPickerOpen && Boolean(step.isInteractive);

  if (!isVisible || !layout || isPaused) return null;

  const { spotlight, tooltip } = layout;
  const interactiveSpotlight = step.isInteractive ? spotlight : null;
  const title = t(`steps.${step.id}.title`);

  const getNextLabel = (): string => {
    if (stepIndex === LAST_STEP) return t("getStarted");

    return interactiveSpotlight ? t("continue") : t("next");
  };

  return createPortal(
    <div className="guide-root">
      {interactiveSpotlight ? (
        <ClickShield spotlight={interactiveSpotlight} />
      ) : (
        <div className={step.target ? "guide-overlay" : "guide-backdrop"} aria-hidden />
      )}

      {spotlight && (
        <div
          className={`guide-spotlight${interactiveSpotlight ? " guide-spotlight--interactive" : ""}`}
          style={spotlight}
          aria-hidden
        />
      )}

      <div
        key={stepIndex}
        className="guide-tooltip"
        style={{ width: TOOLTIP_WIDTH, ...tooltip.position }}
        role="dialog"
        aria-modal
        aria-label={title}
      >
        {tooltip.arrow && (
          <div
            className={`guide-arrow guide-arrow--${tooltip.arrow.side}`}
            style={
              tooltip.arrow.side === "top" || tooltip.arrow.side === "bottom"
                ? { left: tooltip.arrow.offset }
                : { top: tooltip.arrow.offset }
            }
            aria-hidden
          />
        )}

        <div className="guide-dots" aria-hidden>
          {TOUR_STEPS.map(({ id }, index) => (
            <button
              key={id}
              type="button"
              className={`guide-dot${index === stepIndex ? " guide-dot--active" : ""}`}
              onClick={() => setStepIndex(index)}
              tabIndex={-1}
            />
          ))}
          <span className="guide-counter">
            {stepIndex + 1} / {TOUR_STEPS.length}
          </span>
        </div>

        <h3 className="guide-title">{title}</h3>
        <p className="guide-body">{t(`steps.${step.id}.body`)}</p>

        {interactiveSpotlight && (
          <p className="guide-hint">
            <span className="guide-hint-dot" aria-hidden />
            {t(`steps.${step.id}.hint`)}
          </p>
        )}

        <div className="guide-actions">
          <button type="button" className="guide-btn-skip" onClick={dismiss}>
            {t("skipTour")}
          </button>
          <div className="guide-nav">
            {stepIndex > 0 && (
              <button type="button" className="guide-btn-back" onClick={goBack}>
                {t("back")}
              </button>
            )}
            <button type="button" className="guide-btn-next" onClick={goNext} autoFocus>
              {getNextLabel()}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default SwapGuide;
