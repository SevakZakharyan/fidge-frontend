"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AppThemes } from "@/enums/AppThemes";
import { getAppThemeHtmlClassName } from "@/utils/app-theme";

function BtcIcon() {
  return (
    <svg width="43" height="43" viewBox="0 0 43 43" fill="none" aria-hidden>
      <circle cx="21.5" cy="21.5" r="21.5" fill="#F7931A" />
      <path
        fill="#fff"
        d="M29.4 19.2c.33-2.2-1.37-3.38-3.7-4.17l.76-3.04-1.84-.46-.74 2.96a28 28 0 0 0-1.45-.37l.74-2.97-1.84-.46-.75 3.04c-.4-.09-.8-.18-1.18-.28v0l-2.55-.64-.49 1.97s1.36.31 1.33.33c.74.18.87.67.85 1.06L16.8 23.9c-.1.25-.35.63-.93.49 0 0-1.33-.33-1.33-.33l-.92 2.1 2.4.6c.45.11.88.23 1.31.33l-.76 3.07 1.83.46.75-3.04c.49.13.97.25 1.44.37l-.75 3.03 1.84.46.76-3.06c3.17.6 5.55.36 6.56-2.51.81-2.32-.04-3.65-1.72-4.53 1.23-.28 2.16-1.09 2.4-2.73zm-4.3 6.04c-.58 2.32-4.52 1.07-5.8.75l1.03-4.14c1.28.32 5.39.94 4.77 3.39zm.59-6.07c-.52 2.1-3.77 1.03-4.83.77l.94-3.76c1.05.26 4.44.75 3.89 3z"
      />
    </svg>
  );
}

const ASSETS = [
  { name: "SOL", icon: "/icons/chains/solana.svg" },
  { name: "BTC", icon: null },
  { name: "ETH", icon: "/icons/chains/ether.svg" },
  { name: "AVAX", icon: "/icons/chains/avalanche.svg" },
  { name: "TON", icon: "/icons/chains/ton.svg" },
] as const;

// Design-space values — the inner container is a fixed DESIGN_W canvas that CSS
// scales up/down to fill any screen width, so everything stays proportional.
const N = ASSETS.length;
const RADIUS = 130;
const PERIOD = 66667;
const BASE_W = 148;
const BASE_H = 77;
const HALF_W = BASE_W / 2; // 74 — half a card at full scale
const HALF_H = BASE_H / 2;
const S_MIN = 81 / 148;
const S_MAX = 1.0;
const PAD = 20; // gap from each canvas edge
const HALF_H_MIN = HALF_H * S_MIN; // ≈21 — half a card at its smallest (top/bottom)
// Canvas is sized so a full-size card at 0°/180° sits PAD from the L/R edges and
// the smallest cards at 90°/270° sit PAD from the top/bottom edges — nothing clips.
const DESIGN_W = 2 * (PAD + RADIUS + HALF_W); // 448
const DESIGN_H = 2 * (PAD + RADIUS + HALF_H_MIN); // ≈342
const CX = DESIGN_W / 2; // 224
const CY = DESIGN_H / 2; // ≈171 — orbit centre

export default function MobileOrbitAssets() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const update = () => setIsDark(getAppThemeHtmlClassName() === AppThemes.DARK);
    update();
    setMounted(true);
    window.addEventListener("themeChange", update);

    return () => window.removeEventListener("themeChange", update);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const measure = () => {
      if (!wrapRef.current || !innerRef.current) return;
      const sf = wrapRef.current.offsetWidth / DESIGN_W;
      innerRef.current.style.transform = `scale(${sf}) translateX(-50%)`;
      wrapRef.current.style.height = `${DESIGN_H * sf}px`;

      // Keep the gradient border ≥1 rendered pixel so sub-pixel rounding
      // never makes it flicker at screen widths narrower than DESIGN_W.
      const bw = sf < 1 ? `${(2 / sf).toFixed(3)}px` : "2px";
      for (let i = 0; i < N; i++) {
        cardRefs.current[i]?.style.setProperty("--bw", bw);
      }
    };
    measure();
    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  }, [mounted]);

  useEffect(() => {
    const tick = (ts: number) => {
      if (startRef.current === null) startRef.current = ts;
      const progress = ((ts - startRef.current) % PERIOD) / PERIOD;
      const baseAngle = 2 * Math.PI * progress;

      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const angle = (2 * Math.PI * i) / N + baseAngle;
        const c = Math.cos(angle);
        const t = c * c;
        const scale = S_MIN + (S_MAX - S_MIN) * t;
        const x = CX + RADIUS * Math.cos(angle);
        const y = CY + RADIUS * Math.sin(angle);

        el.style.transform = `translate(${(x - HALF_W).toFixed(2)}px, ${(y - HALF_H).toFixed(2)}px) scale(${scale.toFixed(4)})`;
        el.style.zIndex = String(Math.round(t * 10) + 1);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  if (!mounted) return null;

  const ringColor = isDark ? "#513E61" : "#C6B6F0";

  return (
    <div ref={wrapRef} className="mob-orbit-wrap lg:hidden">
      <div ref={innerRef} className="mob-orbit-inner">
        <svg
          width="260"
          height="260"
          viewBox="0 0 260 260"
          fill="none"
          className="mob-orbit-ring"
          aria-hidden
        >
          <circle
            cx="130"
            cy="130"
            r="129.08"
            stroke={ringColor}
            strokeWidth="0.92"
            strokeDasharray="8 8"
          />
        </svg>

        {ASSETS.map((asset, i) => (
          <div
            key={asset.name}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            className="mob-orbit-card"
            style={{
              width: BASE_W,
              height: BASE_H,
              left: 0,
              top: 0,
              transform: "translate(-9999px, -9999px)",
            }}
          >
            <div className="mob-orbit-card-icon">
              {asset.icon ? (
                <Image src={asset.icon} width={43} height={43} alt={asset.name} priority />
              ) : (
                <BtcIcon />
              )}
            </div>
            <span className="mob-orbit-card-name">{asset.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
