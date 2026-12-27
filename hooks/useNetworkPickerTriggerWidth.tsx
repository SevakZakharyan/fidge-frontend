"use client";

import { Chain } from "@/shared";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

/** Logo, chevron, gaps, and horizontal padding (px-6 / py on sm+). */
const HEADER_TRIGGER_CHROME_PX = 120;

export function chainDisplayLabel(chain: Chain, allNetworksLabel: string): string {
  return chain.chainId === -1 ? allNetworksLabel : chain.name;
}

export default function useNetworkPickerTriggerWidth(
  chains: Chain[],
  getLabel: (chain: Chain) => string
) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [labelWidth, setLabelWidth] = useState<number | undefined>(undefined);

  const labels = useMemo(() => chains.map(getLabel), [chains, getLabel]);

  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root || labels.length === 0) {
      setLabelWidth(undefined);

      return;
    }

    const spans = root.querySelectorAll("[data-net-picker-label]");
    let max = 0;

    spans.forEach((node) => {
      max = Math.max(max, node.getBoundingClientRect().width);
    });

    setLabelWidth(Math.ceil(max));
  }, [labels]);

  const triggerWidth =
    labelWidth != null ? Math.ceil(labelWidth + HEADER_TRIGGER_CHROME_PX) : undefined;

  const measureLabels = (
    <div ref={measureRef} className="net-picker-measure" aria-hidden>
      {labels.map((label) => (
        <span key={label} data-net-picker-label className="chain-name-txt">
          {label}
        </span>
      ))}
    </div>
  );

  return { labelWidth, triggerWidth, measureLabels };
}
