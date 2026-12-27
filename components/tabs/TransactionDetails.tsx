"use client";

import { Skeleton } from "@mui/material";
import BigNumber from "bignumber.js";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

import QuoteDetailRow from "@/components/tabs/QuoteDetailRow";
import TooltipContent from "@/components/tooltips-content/TooltipContent";
import Tooltip from "@/components/tooltips/Tooltip";
import { useAppSelector } from "@/redux/hooks";
import { containerVariants } from "@/shared/constants/motion-variants";
import { formatNumber, isValidNumber } from "@/utils/number-format";

/** Widths of the label and the value of each placeholder row. */
const SKELETON_ROWS = [
  [130, 60],
  [110, 80],
  [90, 50],
  [100, 70],
];

const SkeletonBar = ({ width }: { width: number }) => (
  <motion.div
    className="h-4 bg-gray-300/30 dark:bg-gray-600/30 rounded"
    style={{ width }}
    animate={{ opacity: [0.4, 0.8, 0.4] }}
    transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
  />
);

const QuoteRows = () => {
  const t = useTranslations();
  const details = useAppSelector((state) => state.swapQuoteDetails);
  const receivedSymbol = useAppSelector((state) => state.tradeAssets.swapTo.symbol);
  const isFree = details.networkCost === "0.00";

  const formatNetworkCost = (): string => {
    if (isFree) return t("TransactionDetails.networkCost.free");

    return new BigNumber(details.networkCost).lt(0.01)
      ? "<0.01"
      : `$${formatNumber(details.networkCost)}`;
  };

  return (
    <>
      <QuoteDetailRow label={t("TransactionDetails.maxSlippage")}>
        {details.maxSlippagePercent.toFixed(1)}%
        {details.autoMaxSlippage && (
          <span className="px-2 py-0.5 bg-[#DED5F6] dark:bg-[#1c0e3f] rounded-[20px] text-[11px] text-[#8563de] font-medium">
            {t("TransactionDetails.auto")}
          </span>
        )}
      </QuoteDetailRow>

      {details.receivingAtLeast ? (
        <QuoteDetailRow label={t("TransactionDetails.receiveAtLeast")}>
          {formatNumber(details.receivingAtLeast)}{" "}
          {!details.maxImpactReached && receivedSymbol?.toUpperCase()}
        </QuoteDetailRow>
      ) : (
        <Skeleton animation="wave" />
      )}

      {details.feeAmount && (
        <QuoteDetailRow label={`${t("Fee")} (${details.feePercent}%)`}>
          ${formatNumber(details.feeAmount)}
        </QuoteDetailRow>
      )}

      {details.networkCost && (
        <QuoteDetailRow
          label={
            <>
              {t("TransactionDetails.networkCost.label")}
              <Tooltip>
                <TooltipContent message={t("TransactionDetails.networkCost.tooltip")} />
              </Tooltip>
            </>
          }
        >
          <span className="text-[#8563de] font-bold">{formatNetworkCost()}</span>
          {isFree && <span className="line-through ml-1">$$$</span>}
        </QuoteDetailRow>
      )}

      {isValidNumber(details.refundableNetworkCostInNativeToken) && (
        <p className="text-[11px] leading-tight text-[#707388] dark:text-[#858798] font-inter">
          {t("TransactionDetails.networkCost.solanaRefundNote")}
        </p>
      )}
    </>
  );
};

/** The price and the costs of the current quote. */
const TransactionDetails = () => {
  const t = useTranslations();
  const maxImpactReached = useAppSelector((state) => state.swapQuoteDetails.maxImpactReached);
  const { swapFrom, swapTo } = useAppSelector((state) => state.tradeAssets);
  const [isOpen, setIsOpen] = useState(true);

  const hasSoldAmount = isValidNumber(swapFrom.amount);
  const hasQuote = hasSoldAmount && isValidNumber(swapTo.amount);
  const isWaitingForQuote =
    hasSoldAmount && !hasQuote && Boolean(swapFrom.contractAddress && swapTo.contractAddress);

  if (!hasQuote && !isWaitingForQuote) return null;

  const formatPrice = (): string => {
    const price = new BigNumber(swapFrom.amount).div(swapTo.amount).toString();

    return `1 ${swapTo.symbol?.toUpperCase()} = ${formatNumber(price)} ${swapFrom.symbol?.toUpperCase()}`;
  };

  return (
    <div className="w-full p-3 bg-[#f7f5fd]/5 rounded-lg flex flex-col gap-3">
      <button
        type="button"
        className="flex w-full justify-between items-center text-left text-sm font-normal font-inter text-[#333755] dark:text-[#EBEBEE]"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
      >
        {maxImpactReached ? (
          <span className="flex items-center gap-1 text-[#F0B42D]">
            <Image src="/icons/common/warning.svg" alt="" height={18} width={18} />
            {t("TransactionDetails.maxImpact.warning")}
          </span>
        ) : (
          <span>{hasQuote ? formatPrice() : <SkeletonBar width={220} />}</span>
        )}

        <motion.span className="w-6 h-6" animate={{ rotate: isOpen ? 0 : 180 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#5C5F77" aria-hidden>
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M16.0672 14.6565C16.3597 14.3632 16.359 13.8883 16.0657 13.5959L12.5357 10.0759C12.243 9.78398 11.7692 9.78398 11.4765 10.0759L7.94652 13.5959C7.65322 13.8883 7.65254 14.3632 7.94502 14.6565C8.2375 14.9498 8.71237 14.9505 9.00568 14.658L12.0061 11.6661L15.0066 14.658C15.2999 14.9505 15.7747 14.9498 16.0672 14.6565Z"
            />
          </svg>
        </motion.span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={containerVariants}
            className="flex flex-col gap-3 w-full overflow-hidden"
          >
            {hasQuote ? (
              <QuoteRows />
            ) : (
              SKELETON_ROWS.map(([labelWidth, valueWidth]) => (
                <div key={labelWidth} className="flex justify-between items-center">
                  <SkeletonBar width={labelWidth} />
                  <SkeletonBar width={valueWidth} />
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TransactionDetails;
