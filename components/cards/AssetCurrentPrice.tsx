import "@/styles/components/cards/asset-current-price.css";
import ImageWithSkeleton from "@/components/images/ImageWithSkeleton";
import HomePriceCardChart from "@/components/charts/HomePriceCardChart";
import type { TopAsset } from "@/types/top-asset";

const AssetCurrentPrice = ({ assetData }: { assetData: TopAsset }) => {
  const { image, name, symbol, price_change_percentage_24h, chartData } = assetData;

  return (
    <div className="acp-card-container">
      <div className="flex flex-row w-full justify-between items-center acp-f-section">
        <div className="flex flex-row justify-between items-center gap-3">
          <div className="w-12">
            <ImageWithSkeleton src={image} alt="Asset Logo" width={48} height={48} />
          </div>

          <div>
            <span className="asset-symbol">{symbol.toUpperCase()}</span>
          </div>
        </div>

        <div className="acp-name-label">
          <span>{name}</span>
        </div>
      </div>

      <div className="flex w-full items-center justify-between">
        <div>
          <span className="asset-price-percentage">
            {price_change_percentage_24h > 0 && "+"}
            {price_change_percentage_24h.toFixed(2)}
          </span>
        </div>

        <div style={{ width: "90px", height: "30px" }}>
          <HomePriceCardChart
            rawChartData={chartData}
            isIncreasing={price_change_percentage_24h > 0}
          />
        </div>
      </div>
    </div>
  );
};

export default AssetCurrentPrice;
