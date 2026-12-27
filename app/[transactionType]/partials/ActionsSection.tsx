"use client";

import { useTranslations } from "next-intl";

import ConnectWalletBtn from "@/app/[transactionType]/partials/ConnectWalletBtn";
import SwapBtn from "@/app/[transactionType]/partials/_swap/SwapBtn";
import { useBalanceValidation } from "@/hooks/useBalanceValidation";
import { useAppSelector } from "@/redux/hooks";

const ActionsSection = () => {
  const t = useTranslations();
  const walletAddress = useAppSelector((state) => state.wallet.walletAddress);
  const swapFromSelection = useAppSelector((state) => state.tradeAssets.swapFrom);
  const quoteDetails = useAppSelector((state) => state.swapQuoteDetails);
  const { balanceExceeded, insufficientGas } = useBalanceValidation({
    swapFromSelection,
    quoteDetails,
  });

  const renderAction = () => {
    if (!walletAddress) return <ConnectWalletBtn />;

    if (balanceExceeded && swapFromSelection.symbol) {
      return (
        <button className="sw-btn sw-disabled-btn color-[#b7b9c6]">
          {t("Insufficient")} {swapFromSelection.symbol.toUpperCase()} {t("balance")}
        </button>
      );
    }

    if (insufficientGas && swapFromSelection.symbol) {
      return (
        <button className="sw-btn sw-disabled-btn color-[#b7b9c6]">{t("Insufficient")} GAS</button>
      );
    }

    return <SwapBtn />;
  };

  return <div className="pt-3">{renderAction()}</div>;
};

export default ActionsSection;
