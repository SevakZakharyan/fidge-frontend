import { DEMO_ASSETS, type DemoAssetKey } from "@/demo/data/tokens";

const TOP_ASSET_KEYS: DemoAssetKey[] = [
  "ETH",
  "BNB",
  "AVAX",
  "POL",
  "ADA",
  "SOL",
  "DOGE",
  "TON",
  "TRX",
];
const HOURLY_POINTS = 25;
const HOUR_MS = 3_600_000;
const SERIES_START = Date.UTC(2026, 0, 1);

/** Ends on the table price and opens where the 24h change says it did, with a gentle wave between. */
const buildHourlyPrices = (
  usdPrice: number,
  priceChange24h: number,
  seed: number
): [number, number][] => {
  const openingPrice = usdPrice / (1 + priceChange24h / 100);

  return Array.from({ length: HOURLY_POINTS }, (_, hour) => {
    const progress = hour / (HOURLY_POINTS - 1);
    const wave =
      Math.sin(progress * Math.PI * (3 + (seed % 3))) *
      Math.sin(progress * Math.PI) *
      usdPrice *
      0.008;

    return [
      SERIES_START + hour * HOUR_MS,
      openingPrice + (usdPrice - openingPrice) * progress + wave,
    ];
  });
};

/** Same shape as `GET /assets/top-volatile`. */
export const DEMO_TOP_ASSETS = TOP_ASSET_KEYS.map((assetKey, index) => {
  const { name, logoSrc, usdPrice, priceChange24h } = DEMO_ASSETS[assetKey];

  return {
    id: assetKey.toLowerCase(),
    image: logoSrc,
    name,
    symbol: assetKey,
    current_price: Number(usdPrice),
    price_change_percentage_24h: priceChange24h,
    chartData: buildHourlyPrices(Number(usdPrice), priceChange24h, index),
  };
});
