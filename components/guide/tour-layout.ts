import type { Side } from "@/components/guide/tour-steps";

export const TOOLTIP_WIDTH = 300;
const TOOLTIP_HEIGHT = 220;
const SPOTLIGHT_PADDING = 10;
const TOOLTIP_GAP = 16;
const SCREEN_MARGIN = 8;
/** Keeps the arrow away from the rounded corners. */
const ARROW_MARGIN = 20;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface Tooltip {
  position: { top?: number; bottom?: number; left?: number; right?: number };
  /** The side of the tooltip its arrow is on, and the distance along that side. */
  arrow: { side: Side; offset: number } | null;
}

export interface TourLayout {
  spotlight: Box | null;
  tooltip: Tooltip;
}

interface Viewport {
  width: number;
  height: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(value, max));

/** Places the tooltip on one side of the target, or returns `null` when it does not fit there. */
const placeTooltip = (side: Side, spotlight: Box, viewport: Viewport): Tooltip | null => {
  const centerX = spotlight.left + spotlight.width / 2;
  const centerY = spotlight.top + spotlight.height / 2;
  const maxLeft = viewport.width - TOOLTIP_WIDTH - SCREEN_MARGIN;
  const maxTop = viewport.height - TOOLTIP_HEIGHT - SCREEN_MARGIN;
  const left = clamp(centerX - TOOLTIP_WIDTH / 2, SCREEN_MARGIN, maxLeft);
  const top = clamp(centerY - TOOLTIP_HEIGHT / 2, SCREEN_MARGIN, maxTop);
  const arrowX = clamp(centerX - left, ARROW_MARGIN, TOOLTIP_WIDTH - ARROW_MARGIN);
  const arrowY = clamp(centerY - top, ARROW_MARGIN, TOOLTIP_HEIGHT - ARROW_MARGIN);

  switch (side) {
    case "bottom": {
      const topEdge = spotlight.top + spotlight.height + TOOLTIP_GAP;

      return topEdge <= maxTop
        ? { position: { top: topEdge, left }, arrow: { side: "top", offset: arrowX } }
        : null;
    }
    case "top": {
      const bottomEdge = spotlight.top - TOOLTIP_GAP;

      return bottomEdge - TOOLTIP_HEIGHT >= SCREEN_MARGIN
        ? {
            position: { bottom: viewport.height - bottomEdge, left },
            arrow: { side: "bottom", offset: arrowX },
          }
        : null;
    }
    case "right": {
      const leftEdge = spotlight.left + spotlight.width + TOOLTIP_GAP;

      return leftEdge <= maxLeft
        ? { position: { top, left: leftEdge }, arrow: { side: "left", offset: arrowY } }
        : null;
    }
    case "left": {
      const rightEdge = spotlight.left - TOOLTIP_GAP;

      return rightEdge - TOOLTIP_WIDTH >= SCREEN_MARGIN
        ? {
            position: { top, right: viewport.width - rightEdge },
            arrow: { side: "right", offset: arrowY },
          }
        : null;
    }
  }
};

/** Without a target the tooltip is shown in the middle of the screen. */
export const computeTourLayout = (
  target: Box | null,
  preferredSide: Side,
  viewport: Viewport
): TourLayout => {
  const centeredLeft = clamp(
    (viewport.width - TOOLTIP_WIDTH) / 2,
    SCREEN_MARGIN,
    viewport.width - TOOLTIP_WIDTH - SCREEN_MARGIN
  );

  if (!target) {
    const centeredTop = Math.max((viewport.height - TOOLTIP_HEIGHT) / 2, SCREEN_MARGIN);

    return {
      spotlight: null,
      tooltip: { position: { top: centeredTop, left: centeredLeft }, arrow: null },
    };
  }

  const spotlight: Box = {
    top: target.top - SPOTLIGHT_PADDING,
    left: target.left - SPOTLIGHT_PADDING,
    width: target.width + SPOTLIGHT_PADDING * 2,
    height: target.height + SPOTLIGHT_PADDING * 2,
  };
  const sides: Side[] = [preferredSide, "bottom", "top", "right", "left"];

  for (const side of sides) {
    const tooltip = placeTooltip(side, spotlight, viewport);

    if (tooltip) return { spotlight, tooltip };
  }

  return {
    spotlight,
    tooltip: { position: { bottom: TOOLTIP_GAP, left: centeredLeft }, arrow: null },
  };
};
