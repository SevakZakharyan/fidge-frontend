import type { PricePoint } from "@/utils/chart-smoothing";

/** A token on the landing page's price cards, as the API returns it. */
export interface TopAsset {
  image: string;
  name: string;
  symbol: string;
  price_change_percentage_24h: number;
  chartData: PricePoint[];
}
