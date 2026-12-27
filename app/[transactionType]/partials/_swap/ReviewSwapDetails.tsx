"use client";

import BigNumber from "bignumber.js";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { useConfirmSwap } from "@/app/[transactionType]/partials/_swap/hooks/useConfirmSwap";
import TradeItem from "@/components/modals/review-transaction-modal/TradeItem";
import NativeCrossChainFlow from "@/components/NativeCrossChainFlow";
import QuoteDetailRow from "@/components/tabs/QuoteDetailRow";
import TooltipContent from "@/components/tooltips-content/TooltipContent";
import Tooltip from "@/components/tooltips/Tooltip";
import { setRetries } from "@/redux/features/swapQuoteSettingsSlice";
import { clearData } from "@/redux/features/tradeAssetsSlice";
import { setCrossChainReceiverAddress } from "@/redux/features/tradeSwapSettingsSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { containerVariants } from "@/shared/constants/motion-variants";
import { SwapStatus } from "@/types/swap";
import { isEvmChainId } from "@/utils/dest-chain-visibility";
import { formatNumber } from "@/utils/number-format";
import { usdApproxForSelection } from "@/utils/usd-approx-for-selection";

/** How many more times the quote is refreshed while the user reviews it. */
const QUOTE_RETRIES_IN_REVIEW = 5;

const OnChainTransactionNotice = () => {
  const t = useTranslations();

  return (
    <div className="sw-onchain-tx-notice" role="note">
      <svg
        className="sw-onchain-tx-notice__icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4M12 8h.01" />
      </svg>
      <span className="sw-onchain-tx-notice__text">
        {t("SwapConfirmation.messages.crossChain.nativeTxNotice")}
      </span>
    </div>
  );
};

const ReviewSwapDetails = ({ closeParentModal }: { closeParentModal: () => void }) => {
  const t = useTranslations();
  const dispatch = useAppDispatch();
  const { swapFrom, swapTo } = useAppSelector((state) => state.tradeAssets);
  const details = useAppSelector((state) => state.swapQuoteDetails);
  const swapState = useAppSelector((state) => state.confirmedSwap.state);
  const walletAssets = useAppSelector((state) => state.wallet.walletAssets);
  const chains = useAppSelector((state) => state.chains.chains);
  const confirmSwap = useConfirmSwap(closeParentModal);

  // Selling a native token across chains is one on-chain transaction, which costs gas. Other
  // cross-chain swaps are only signed.
  const isNativeEvmCrossChainSell =
    swapFrom.contractAddress === "native" &&
    isEvmChainId(swapFrom.chainId) &&
    swapTo.chainId !== null &&
    swapFrom.chainId !== swapTo.chainId;

  useEffect(() => {
    dispatch(setRetries({ retries: QUOTE_RETRIES_IN_REVIEW }));
  }, [dispatch]);

  useEffect(() => {
    if (swapState !== SwapStatus.SUCCESS) return;

    dispatch(clearData({ tabName: "swapFrom" }));
    dispatch(clearData({ tabName: "swapTo" }));
    dispatch(setCrossChainReceiverAddress(""));
  }, [swapState, dispatch]);

  /** `null` when the price is unknown, which is common for a token the user does not own yet. */
  const formatUsdApprox = (selection: typeof swapFrom): string | null => {
    const usdValue = usdApproxForSelection(walletAssets, chains, selection);

    return usdValue && t("swapTrading.usdApprox", { value: formatNumber(usdValue.toString()) });
  };

  const formatNetworkCost = (networkCost: string): string => {
    if (networkCost === "0.00") {
      return isNativeEvmCrossChainSell ? t("ReviewSwap.networkFeeApplies") : t("Free");
    }

    return new BigNumber(networkCost).lt(0.01) ? "<0.01" : `$${formatNumber(networkCost)}`;
  };

  return (
    <div>
      <TradeItem
        tradeOption={t("Sell")}
        amount={formatNumber(swapFrom.amount || "0")}
        fullAmount={swapFrom.amount}
        symbol={swapFrom.symbol}
        logoUrl={swapFrom.logoUrl}
        usdApprox={formatUsdApprox(swapFrom)}
      />
      <TradeItem
        tradeOption={t("Buy")}
        amount={formatNumber(swapTo.amount || "0")}
        fullAmount={swapTo.amount}
        symbol={swapTo.symbol}
        logoUrl={swapTo.logoUrl}
        usdApprox={formatUsdApprox(swapTo)}
      />

      <div className="rounded-[2px] h-0.5 bg-[#292C44] mt-4" />

      <motion.div
        initial="closed"
        animate="open"
        variants={containerVariants}
        className="mt-4 flex flex-col gap-3 w-full overflow-hidden"
      >
        {details.receivingAtLeast && (
          <QuoteDetailRow label={t("ReviewSwap.receive.atLeast")}>
            <span>
              {formatNumber(details.receivingAtLeast)}{" "}
              {!details.maxImpactReached && swapTo.symbol?.toUpperCase()}
            </span>
          </QuoteDetailRow>
        )}

        {details.feeAmount && (
          <QuoteDetailRow label={`${t("Fee")} (${details.feePercent}%)`}>
            <span>${formatNumber(details.feeAmount)}</span>
          </QuoteDetailRow>
        )}

        {details.networkCost && (
          <QuoteDetailRow
            label={
              <>
                {t("NetworkCost")}
                <Tooltip>
                  <TooltipContent message={t("ReviewSwap.networkCost")} />
                </Tooltip>
              </>
            }
          >
            <span className="text-[#8563de] font-bold">
              {formatNetworkCost(details.networkCost)}
            </span>
          </QuoteDetailRow>
        )}
      </motion.div>

      <NativeCrossChainFlow />
      {isNativeEvmCrossChainSell && <OnChainTransactionNotice />}

      <div className="mt-4">
        <button type="button" className="sw-btn" onClick={confirmSwap}>
          {t("ReviewSwap.confirm")}
        </button>
      </div>
    </div>
  );
};

export default ReviewSwapDetails;
