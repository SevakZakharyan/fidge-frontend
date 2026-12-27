"use client";

import { setAsset } from "@/redux/features/tradeAssetsSlice";
import { useState } from "react";
import { useAppSelector } from "@/redux/hooks";
import { useDispatch } from "react-redux";

const ReverseAssetsBtn = () => {
  const dispatch = useDispatch();
  const [key, setKey] = useState(0);
  const swapFromSelection = useAppSelector((state) => state.tradeAssets.swapFrom);
  const swapToSelection = useAppSelector((state) => state.tradeAssets.swapTo);

  const reverseAssets = () => {
    setKey((prevKey) => prevKey + 1);
    const newSwapFromSelection = swapToSelection;
    const newSwapToSelection = swapFromSelection;

    dispatch(setAsset({ ...newSwapFromSelection, tabName: "swapFrom" }));
    dispatch(setAsset({ ...newSwapToSelection, tabName: "swapTo" }));
  };

  return (
    <div className="p-2 relative">
      <button
        key={key}
        className={`swap-assets-pos ${key > 0 ? "animate" : ""}`}
        onClick={reverseAssets}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            d="M11.5 4V20M11.5 20L6 14.7621M11.5 20L17 14.7621"
            stroke="#A58DE7"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
};

export default ReverseAssetsBtn;
