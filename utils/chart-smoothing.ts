/** `[timestamp in ms, price]` */
export type PricePoint = [number, number];

interface ChartPoint {
  time: string;
  price: number;
}

const MAX_POINTS = 100;
const SMOOTHING_WINDOW = 30;
const SAMPLE_SIZE = 50;

/** Keeps the first and last point plus the ones where the price moved the most. */
const keepLargestMoves = (points: PricePoint[]): PricePoint[] => {
  if (points.length <= MAX_POINTS) return points;

  const moves = points.map(([, price], index) => ({
    index,
    size: index === 0 ? 0 : Math.abs(price - points[index - 1][1]),
  }));
  const largestMoves = moves
    .sort((first, second) => second.size - first.size)
    .slice(0, MAX_POINTS - 2)
    .map(({ index }) => index);

  return [0, ...largestMoves, points.length - 1]
    .sort((first, second) => first - second)
    .map((index) => points[index]);
};

/** Turns a raw price history into the short, smooth line shown on the price cards. */
export const smoothPriceHistory = (history: PricePoint[]): ChartPoint[] => {
  if (history.length === 0) {
    return [{ time: new Date().toLocaleTimeString(), price: 1 }];
  }

  const points = keepLargestMoves(history);
  // A short series gets a smaller window, or averaging would flatten it into a straight line.
  const windowSize = Math.min(SMOOTHING_WINDOW, Math.max(1, Math.round(points.length * 0.3)));

  const smoothed = points.map(([timestamp], index) => {
    const start = Math.max(0, index - Math.floor(windowSize / 2));
    const neighbours = points.slice(start, index + Math.ceil(windowSize / 2));
    const priceSum = neighbours.reduce((sum, [, price]) => sum + price, 0);

    return {
      time: new Date(timestamp).toLocaleTimeString(),
      price: priceSum / neighbours.length,
    };
  });
  const sampleInterval = Math.max(1, Math.floor(smoothed.length / SAMPLE_SIZE));

  return smoothed.filter((_, index) => index % sampleInterval === 0);
};
