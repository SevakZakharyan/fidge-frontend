import { describe, expect, it } from "vitest";

import { computeTourLayout } from "@/components/guide/tour-layout";

const DESKTOP = { width: 1400, height: 900 };
const target = (top: number, left: number) => ({ top, left, width: 100, height: 40 });

describe("computeTourLayout", () => {
  it("centers the tooltip without a target", () => {
    expect(computeTourLayout(null, "bottom", DESKTOP)).toEqual({
      spotlight: null,
      tooltip: { position: { top: 340, left: 550 }, arrow: null },
    });
  });

  it("uses the preferred side and points the arrow at the middle of the target", () => {
    const { spotlight, tooltip } = computeTourLayout(target(300, 600), "bottom", DESKTOP);

    expect(spotlight).toEqual({ top: 290, left: 590, width: 120, height: 60 });
    expect(tooltip).toEqual({
      position: { top: 366, left: 500 },
      arrow: { side: "top", offset: 150 },
    });
  });

  it("moves above a target at the bottom of the screen", () => {
    const { tooltip } = computeTourLayout(target(800, 600), "bottom", DESKTOP);

    expect(tooltip.arrow?.side).toBe("bottom");
    expect(tooltip.position).toMatchObject({ bottom: 126 });
  });

  it("keeps the tooltip on the screen when the target is at its edge", () => {
    const { tooltip } = computeTourLayout(target(300, 0), "bottom", DESKTOP);

    expect(tooltip).toMatchObject({ position: { left: 8 }, arrow: { offset: 42 } });
  });

  it("stays visible without an arrow when no side has room", () => {
    const { tooltip } = computeTourLayout(target(100, 100), "right", { width: 320, height: 280 });

    expect(tooltip).toEqual({ position: { bottom: 16, left: 10 }, arrow: null });
  });
});
