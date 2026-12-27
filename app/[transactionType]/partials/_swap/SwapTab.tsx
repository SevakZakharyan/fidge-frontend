"use client";

import "@/styles/components/tabs/swap-tab.css";
import { useTranslations } from "next-intl";

import ActionsSection from "@/app/[transactionType]/partials/ActionsSection";
import ReverseAssetsBtn from "@/app/[transactionType]/partials/ReverseAssetsBtn";
import AutoWrapNotice from "@/app/[transactionType]/partials/_swap/AutoWrapNotice";
import CrossChainReceiverField from "@/app/[transactionType]/partials/_swap/CrossChainReceiverField";
import { useNativeAutoWrap } from "@/app/[transactionType]/partials/_swap/hooks/useNativeAutoWrap";
import { useSwapPairFromDeeplink } from "@/app/[transactionType]/partials/_swap/hooks/useSwapPairFromDeeplink";
import { useSwapPairGuards } from "@/app/[transactionType]/partials/_swap/hooks/useSwapPairGuards";
import RefreshPriceBtn from "@/components/buttons/RefreshPriceBtn";
import SwapGuide from "@/components/guide/SwapGuide";
import TradingTab from "@/components/tabs/TradingTab";
import { useLiveSwapQuote } from "@/hooks/useLiveSwapQuote";
import { useAppSelector } from "@/redux/hooks";
import { isEvmSolanaCrossChainSwap } from "@/shared";
import { isValidReceiverForDestinationChain } from "@/utils/cross-chain-receiver-address";

const SwapTab = () => {
  const t = useTranslations();
  const swapFrom = useAppSelector((state) => state.tradeAssets.swapFrom);
  const swapTo = useAppSelector((state) => state.tradeAssets.swapTo);
  const { crossChainReceiverAddress, nativeUnsupportedRoute } = useAppSelector(
    (state) => state.tradeSwapSettings
  );

  const routeKey =
    swapFrom.chainId !== null && swapTo.chainId !== null
      ? `${swapFrom.chainId}:${swapTo.chainId}`
      : null;
  const isNativeSellUnsupported =
    swapFrom.contractAddress === "native" &&
    routeKey !== null &&
    nativeUnsupportedRoute === routeKey;

  // The receiver is optional while quoting, but an address that was entered has to be valid.
  const needsReceiver = isEvmSolanaCrossChainSwap(swapFrom.chainId, swapTo.chainId);
  const receiverAddress = crossChainReceiverAddress.trim();
  const isReceiverInvalid =
    needsReceiver &&
    swapTo.chainId !== null &&
    receiverAddress !== "" &&
    !isValidReceiverForDestinationChain(receiverAddress, swapTo.chainId);

  useSwapPairFromDeeplink();
  const quote = useLiveSwapQuote({
    isBlocked: isReceiverInvalid || isNativeSellUnsupported,
    stopAfterRepeatedFailures: true,
  });
  const autoWrap = useNativeAutoWrap({
    isNativeSellUnsupported,
    onSellTokenCleared: quote.stop,
  });
  useSwapPairGuards({ routeKey, onTokenRemoved: quote.stop });

  return (
    <div>
      <div data-tour="swap-from">
        <TradingTab assetKey="swapFrom" actionTypeTitle={t("Sell")} />
      </div>

      {autoWrap.wrappedSymbol && (
        <AutoWrapNotice
          wrappedSymbol={autoWrap.wrappedSymbol}
          onUndo={autoWrap.undo}
          onDismiss={autoWrap.dismiss}
        />
      )}

      <div data-tour="swap-reverse">
        <ReverseAssetsBtn />
      </div>

      <div data-tour="swap-to">
        <TradingTab assetKey="swapTo" actionTypeTitle={t("Buy")} />
      </div>

      {needsReceiver && swapFrom.contractAddress && swapTo.contractAddress && (
        <CrossChainReceiverField
          destinationChainId={swapTo.chainId}
          isInvalid={isReceiverInvalid}
        />
      )}

      {quote.showRefreshButton && (
        <div className="pt-3">
          <RefreshPriceBtn onClick={quote.refresh} />
        </div>
      )}

      <div data-tour="swap-action">
        <ActionsSection />
      </div>

      <SwapGuide />
    </div>
  );
};

export default SwapTab;
