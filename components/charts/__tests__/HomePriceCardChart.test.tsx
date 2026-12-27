// @vitest-environment jsdom
import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import HomePriceCardChart from "../HomePriceCardChart";

type ChartPoint = { time: string; price: number };

const renderedSeries: ChartPoint[][] = [];

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  LineChart: ({ data, children }: { data: ChartPoint[]; children: ReactNode }) => {
    renderedSeries.push(data);

    return <div>{children}</div>;
  },
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

const HOUR_MS = 60 * 60 * 1000;

function hourlySeries(prices: number[]): [number, number][] {
  return prices.map((price, index) => [Date.UTC(2026, 8, 29) + index * HOUR_MS, price]);
}

function renderSmoothedPrices(rawChartData: [number, number][]): number[] {
  renderedSeries.length = 0;
  render(<HomePriceCardChart rawChartData={rawChartData} isIncreasing />);

  return renderedSeries[renderedSeries.length - 1].map((point) => point.price);
}

describe("HomePriceCardChart smoothing", () => {
  it("keeps the shape of a short 25-point hourly series instead of flattening it", () => {
    const vShapedPrices = Array.from({ length: 25 }, (_, hour) => Math.abs(hour - 12) * 2);

    const smoothedPrices = renderSmoothedPrices(hourlySeries(vShapedPrices));

    expect(smoothedPrices).toHaveLength(25);
    expect(Math.min(...smoothedPrices)).toBeLessThan(Math.max(...smoothedPrices) / 2);
  });

  it("still smooths a 100-point series with the full 30-point window", () => {
    const stepPrices = Array.from({ length: 100 }, (_, index) => (index < 50 ? 0 : 100));

    const smoothedPrices = renderSmoothedPrices(hourlySeries(stepPrices));

    // Every 2nd point is sampled, so index 20 is raw point 40: its 30-point window (25..54) holds 5 of the 100s.
    expect(smoothedPrices[20]).toBeCloseTo(100 * (5 / 30), 5);
  });

  it("renders a flat placeholder point when there is no data", () => {
    expect(renderSmoothedPrices([])).toEqual([1]);
  });
});
