import { useId, useMemo } from "react";
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { type PricePoint, smoothPriceHistory } from "@/utils/chart-smoothing";

const LINE_COLORS = {
  rising: { from: "rgba(54, 187, 255, 0.50)", to: "#63C178" },
  falling: { from: "rgba(188, 61, 203, 0.50)", to: "#E3507A" },
};

interface HomePriceCardChartProps {
  rawChartData: PricePoint[];
  isIncreasing: boolean;
}

const HomePriceCardChart = ({ rawChartData, isIncreasing }: HomePriceCardChartProps) => {
  const data = useMemo(() => smoothPriceHistory(rawChartData ?? []), [rawChartData]);
  // React's ids contain characters that are not valid inside a CSS `url(#…)`.
  const gradientId = `price-line-${useId().replace(/\W/g, "")}`;
  const colors = isIncreasing ? LINE_COLORS.rising : LINE_COLORS.falling;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="50%" stopColor={colors.from} />
            <stop offset="100%" stopColor={colors.to} />
          </linearGradient>
        </defs>

        <Line
          type="monotone"
          dataKey="price"
          stroke={`url(#${gradientId})`}
          strokeWidth={4}
          dot={false}
        />

        <XAxis hide />
        <YAxis domain={["dataMin", "dataMax"]} hide />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default HomePriceCardChart;
