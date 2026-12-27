import React from "react";

const TradeDetailsItem = ({ title, children }: { title: string; children: React.ReactNode }) => {
  return (
    <div className="flex justify-between">
      <div>
        <span className="dark:text-[#ECF1F0] text-[#333755]">{title}</span>
      </div>

      <div>{children}</div>
    </div>
  );
};

export default TradeDetailsItem;
