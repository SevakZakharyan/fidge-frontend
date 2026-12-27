"use client";

import ModalSwitcherS1 from "@/components/switchers/ModalSwitcherS1";
import { useDispatch } from "react-redux";
import { useAppSelector } from "@/redux/hooks";
import {
  setMaxSlippage,
  setTransactionDeadline,
  initialState,
  setAutoMaxSlippage,
} from "@/redux/features/tradeSwapSettingsSlice";
import TradeDetailsItem from "@/components/modals/TradeDetailsItem";
import { useTranslations } from "next-intl";

const TradingDetails = ({ onClose }: { onClose: () => void }) => {
  const dispatch = useDispatch();
  const maxSlippage = useAppSelector((state) => state.tradeSwapSettings.maxSlippage);
  const transactionDeadline = useAppSelector(
    (state) => state.tradeSwapSettings.transactionDeadline
  );
  const autoSlippage = useAppSelector((state) => state.tradeSwapSettings.autoMaxSlippage);
  const t = useTranslations();

  const toggleAutoSlippage = (state: boolean) => {
    dispatch(setAutoMaxSlippage(state));
    dispatch(setMaxSlippage(initialState.maxSlippage));
  };

  const handleMaxSlippage = (value: string) => {
    const parsedNum = Number(value);
    if (parsedNum >= 0 && parsedNum <= 20) {
      dispatch(setMaxSlippage(value));
    }
  };

  const handleDeadlineUpdate = (value: string) => {
    const parsedNum = Number(value);

    if (parsedNum >= 0 && parsedNum <= 60) {
      dispatch(setTransactionDeadline(value));
    }
  };

  return (
    <div className="pb-3 trading-details-container">
      <div className="flex gap-6 flex-col">
        <div className="td-title">
          <span>{t("settings.swap.title")}</span>
        </div>

        <div className="flex flex-col gap-4">
          <TradeDetailsItem title={t("TransactionDetails.auto")}>
            <ModalSwitcherS1 checkedState={toggleAutoSlippage} defaultState={autoSlippage} />
          </TradeDetailsItem>

          <TradeDetailsItem title={t("TransactionDetails.maxSlippage")}>
            <div
              className={`w-[100px] h-9 px-3 py-2  ${autoSlippage ? "dark:bg-[#292c44] bg-[#2E324D1A]" : "dark:bg-[#1f2133] bg-[#F7F5FD]"} rounded-[42px] border border-[#C2C3CC] dark:border-[#333755] justify-between items-center inline-flex`}
            >
              <div className="justify-start items-start gap-3 flex">
                <input
                  onChange={(e) => handleMaxSlippage(e.target.value)}
                  type="text"
                  value={maxSlippage}
                  disabled={autoSlippage}
                  className={`${autoSlippage ? "dark:text-[#5c5f77] text-[#999BAA] :disabled" : "text-[#333755] dark:text-[#EBEBEE]"}  text-base font-normal font-inter w-full bg-transparent`}
                />
              </div>
              <div className="justify-start items-start gap-3 flex">
                <div
                  className={` ${autoSlippage ? "dark:text-[#5c5f77] text-[#999BAA]" : "dark:text-[#999baa] text-[#858799]"} text-base font-normal font-inter`}
                >
                  %
                </div>
              </div>
            </div>
          </TradeDetailsItem>

          <TradeDetailsItem title={t("TransactionDetails.deadline")}>
            <div className="w-[100px] h-9 px-3 py-2 dark:bg-[#1f2133] bg-[#F7F5FD] rounded-[42px] border border-[#C2C3CC] dark:border-[#333755] justify-between items-center inline-flex">
              <div className="justify-start items-start gap-3 flex">
                <input
                  type="text"
                  onChange={(e) => handleDeadlineUpdate(e.target.value)}
                  value={transactionDeadline}
                  className="text-[#333755] dark:text-[#EBEBEE] text-base font-normal font-['Inter'] bg-transparent w-full"
                />
              </div>
              <div className="justify-start items-start gap-3 flex">
                <div className="dark:text-[#999baa] text-[#858799] text-base font-normal font-['Inter']">
                  {t("Min")}
                </div>
              </div>
            </div>
          </TradeDetailsItem>
        </div>

        <div>
          <button onClick={() => onClose()} className="td-close-btn">
            {t("Close")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TradingDetails;
