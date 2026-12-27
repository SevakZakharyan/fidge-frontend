import Image from "next/image";
import React from "react";

import Tooltip from "@/components/tooltips/Tooltip";

const TradeItem = ({
  tradeOption,
  amount,
  fullAmount,
  symbol,
  logoUrl,
  usdApprox,
}: {
  tradeOption: string;
  amount: string;
  fullAmount: string;
  symbol: string | null;
  logoUrl: string | null;
  usdApprox?: string | null;
}) => {
  const safeLogo = logoUrl || "/logo-white.svg";
  const symbolUpper = symbol ? symbol.toUpperCase() : "";

  return (
    <div>
      <div className="rounded-full dark:bg-[#292C4480] bg-[#D6CBF480] px-4 py-2 w-max mb-4 mt-6">
        <span className="font-inter font-medium sm:text-base text-sm dark:text-[#EBEBEE] text-[#333755]">
          {tradeOption}
        </span>
      </div>

      {/* items-center centers the icon against the whole amount+USD stack, not just the number line. */}
      <div className="flex items-center gap-4 min-w-0 overflow-hidden">
        <div className="relative shrink-0 h-10 w-10">
          <Image
            className="rounded-full object-cover h-full w-full"
            src={safeLogo}
            alt={symbol || "Asset logo"}
            height={40}
            width={40}
          />
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-baseline gap-1.5 font-inter min-w-0 overflow-hidden">
            {/* Hero: formatted amount. The full, unrounded value lives in the hover tooltip. */}
            <Tooltip
              trigger={
                <span className="dark:text-[#EBEBEE] text-[#333755] text-2xl sm:text-4xl leading-none truncate cursor-default">
                  {amount}
                </span>
              }
            >
              <div className="max-w-[280px] break-all rounded-lg px-3 py-2 shadow dark:bg-[#1a1c2b] bg-[#f7f5fd] dark:text-[#d6d7dd] text-[#333755] text-sm font-inter">
                {fullAmount}
                {symbolUpper && ` ${symbolUpper}`}
              </div>
            </Tooltip>

            {/* Secondary: symbol, smaller + muted so the number reads as the hero. */}
            <span className="dark:text-[#9A9CB0] text-[#5C5F77] text-lg sm:text-2xl leading-none font-medium shrink-0">
              {symbolUpper}
            </span>
          </div>

          {/* Muted USD line, left-aligned with the start of the amount number. */}
          {usdApprox && <div className="ttc-usd-approx mt-1">{usdApprox}</div>}
        </div>
      </div>
    </div>
  );
};

export default TradeItem;
