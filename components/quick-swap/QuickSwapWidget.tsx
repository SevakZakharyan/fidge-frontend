"use client";

import "@/styles/components/tabs/swap-tab.css";
import "@/styles/components/quick-swap-widget.css";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { clearData } from "@/redux/features/tradeAssetsSlice";
import { resetSwapQuoteDetails } from "@/redux/features/swapQuoteDetailsSlice";
import {
  setCrossChainReceiverAddress,
  setNativeUnsupportedRoute,
} from "@/redux/features/tradeSwapSettingsSlice";
import { isValidNumber } from "@/utils/number-format";
import TradingTab from "@/components/tabs/TradingTab";
import ReverseAssetsBtn from "@/app/[transactionType]/partials/ReverseAssetsBtn";
import TransactionDetails from "@/components/tabs/TransactionDetails";
import RefreshPriceBtn from "@/components/buttons/RefreshPriceBtn";
import { useLiveSwapQuote } from "@/hooks/useLiveSwapQuote";
import { buildSwapDeeplink } from "@/utils/swap-deeplink";

/**
 * Landing page version of the swap form. It shows a live quote without a wallet and hands the pair
 * over to the swap page, where the swap itself happens.
 */
const QuickSwapWidget = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const t = useTranslations();

  const swapFrom = useAppSelector((state) => state.tradeAssets.swapFrom);
  const swapTo = useAppSelector((state) => state.tradeAssets.swapTo);
  const quote = useLiveSwapQuote();

  useEffect(
    function clearOnMount() {
      dispatch(clearData({ tabName: "swapFrom" }));
      dispatch(clearData({ tabName: "swapTo" }));
      dispatch(setCrossChainReceiverAddress(""));
      dispatch(setNativeUnsupportedRoute(null));
      dispatch(resetSwapQuoteDetails());
    },
    [dispatch]
  );

  const canSwap = Boolean(
    swapFrom.contractAddress && swapTo.contractAddress && isValidNumber(swapFrom.amount)
  );

  const goToSwap = () => {
    const href = buildSwapDeeplink({
      from: swapFrom.contractAddress,
      fromChain: swapFrom.chainId,
      to: swapTo.contractAddress,
      toChain: swapTo.chainId,
      amount: swapFrom.amount,
    });

    router.push(href);
  };

  return (
    <div className="qsw-card" data-tour="quick-swap-widget">
      <div className="qsw-header">
        <span className="qsw-title">{t("quickSwap.title")}</span>
        <span className="qsw-subtitle">{t("quickSwap.subtitle")}</span>
      </div>

      <div data-tour="swap-from">
        <TradingTab assetKey="swapFrom" actionTypeTitle={t("Sell")} />
      </div>

      <div data-tour="swap-reverse">
        <ReverseAssetsBtn />
      </div>

      <div data-tour="swap-to">
        <TradingTab assetKey="swapTo" actionTypeTitle={t("Buy")} />
      </div>

      <TransactionDetails />

      {quote.showRefreshButton && <RefreshPriceBtn onClick={quote.refresh} />}

      <button
        type="button"
        className={`sw-btn qsw-cta ${canSwap ? "" : "sw-disabled-btn"}`}
        onClick={goToSwap}
        disabled={!canSwap}
      >
        {t("quickSwap.swapCta")}
      </button>
    </div>
  );
};

export default QuickSwapWidget;
