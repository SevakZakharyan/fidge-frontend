"use client";

import "@/styles/components/swap-status-indicator.css";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";

import SwapStatusMark from "@/components/swap-status/SwapStatusMark";
import SwapStatusRow from "@/components/swap-status/SwapStatusRow";
import useSwapStatusTracking from "@/hooks/useSwapStatusTracking";
import { clearTerminalSwaps } from "@/redux/features/swapTrackerSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { deriveIndicatorState, sortBySubmittedDesc } from "@/utils/swap-tracker-view";

const ENTRANCE_MS = 1600;
const ELAPSED_REFRESH_MS = 15_000;
const CHIP_LABEL_KEYS = { pending: "chip.pending", error: "chip.failed", success: "chip.done" };

/** The floating pill that follows submitted swaps on every page, also after a reload. */
const SwapStatusIndicator = () => {
  const t = useTranslations("SwapStatusIndicator");
  const dispatch = useAppDispatch();
  const swapsMap = useAppSelector((state) => state.swapTracker.swaps);
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [entering, setEntering] = useState(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const entranceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useSwapStatusTracking();

  const swaps = useMemo(() => sortBySubmittedDesc(Object.values(swapsMap)), [swapsMap]);
  const indicator = deriveIndicatorState(swaps);
  const hasTerminal = swaps.some(({ status }) => status !== "pending");

  // Draws attention to a new swap. Status changes of a known one stay quiet.
  useEffect(() => {
    const ids = Object.keys(swapsMap);
    const hasNew = ids.some((id) => !seenIdsRef.current.has(id));
    seenIdsRef.current = new Set(ids);
    if (!hasNew) return;

    setEntering(true);
    clearTimeout(entranceTimer.current);
    entranceTimer.current = setTimeout(() => setEntering(false), ENTRANCE_MS);

    return () => clearTimeout(entranceTimer.current);
  }, [swapsMap]);

  useEffect(() => {
    if (swaps.length === 0) return;
    const id = setInterval(() => setNow(Date.now()), ELAPSED_REFRESH_MS);

    return () => clearInterval(id);
  }, [swaps.length]);

  // The next swap should not open the panel again.
  useEffect(() => {
    if (!indicator.visible && expanded) setExpanded(false);
  }, [indicator.visible, expanded]);

  if (!indicator.visible) return null;

  const chipLabel = t(CHIP_LABEL_KEYS[indicator.visual]);

  return (
    <div className="ssi-root">
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="panel"
            className="ssi-panel"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <div className="ssi-panel__header">
              <span className="ssi-panel__title">{t("title")}</span>
              <div className="ssi-panel__header-actions">
                {hasTerminal && (
                  <button className="ssi-textbtn" onClick={() => dispatch(clearTerminalSwaps())}>
                    {t("clearAll")}
                  </button>
                )}
                <button
                  className="ssi-iconbtn"
                  onClick={() => setExpanded(false)}
                  aria-label={t("collapse")}
                  title={t("collapse")}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="ssi-panel__list">
              {swaps.map((swap) => (
                <SwapStatusRow key={swap.swapIntentId} swap={swap} now={now} />
              ))}
            </div>

            <p className="ssi-reassure">{t("reassurance")}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        className={`ssi-chip${entering ? " ssi-chip--enter" : ""}`}
        onClick={() => setExpanded((isExpanded) => !isExpanded)}
        aria-label={chipLabel}
        aria-expanded={expanded}
      >
        <span className={`ssi-icon ssi-icon--${indicator.visual}`}>
          <SwapStatusMark visual={indicator.visual} loaderSize={24} />
        </span>
        <span className="ssi-chip__label">{chipLabel}</span>
        {indicator.count > 1 && <span className="ssi-chip__count">{indicator.count}</span>}
      </button>
    </div>
  );
};

export default SwapStatusIndicator;
