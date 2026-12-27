"use client";
import "@/styles/components/tabs/trading-tab.css";
import BigNumber from "bignumber.js";
import React, { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setTokenPickerOpen } from "@/redux/features/swapTourSlice";
import { setAmount } from "@/redux/features/tradeAssetsSlice";
import ImageWithSkeleton from "@/components/images/ImageWithSkeleton";
import { formatNumber, isValidNumber } from "@/utils/number-format";
import { resetRetriesCount } from "@/redux/features/swapQuoteSettingsSlice";
import SwapAssetsModal from "@/app/[transactionType]/partials/_swap/SwapAssetsModal";
import { useTranslations } from "next-intl";
import { findWalletTokenForTradeSelection } from "@/utils/wallet-token-for-trade";
import { usdApproxForSelection } from "@/utils/usd-approx-for-selection";
import { amountFromBalanceFraction } from "@/utils/amount-from-balance-fraction";

const AMOUNT_PATTERN = /^(?!\.)(0(\.\d*)?|[1-9]\d*(\.\d*)?)$/;
const AMOUNT_DEBOUNCE_MS = 500;

const BALANCE_PRESETS = [
  { fraction: 0.25, label: "swapTrading.pct25" },
  { fraction: 0.5, label: "swapTrading.pct50" },
  { fraction: "max", label: "swapTrading.max" },
] as const;

const ChevronRightIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12.9555 11.0741C13.3466 10.6841 13.9798 10.685 14.3697 11.0761L19.0631 15.7828C19.4523 16.1731 19.4523 16.8047 19.0631 17.195L14.3697 21.9017C13.9798 22.2928 13.3466 22.2937 12.9555 21.9037C12.5644 21.5137 12.5635 20.8806 12.9535 20.4895L16.9427 16.4889L12.9535 12.4883C12.5635 12.0972 12.5644 11.4641 12.9555 11.0741Z"
      fill="#5C5F77"
    />
  </svg>
);

interface TradingTabProps {
  assetKey: "swapTo" | "swapFrom";
  actionTypeTitle: string;
}

const TradingTab = ({ assetKey, actionTypeTitle }: TradingTabProps) => {
  const dispatch = useAppDispatch();
  const [showModal, setShowModal] = useState(false);
  const amountInputRef = useRef<HTMLInputElement>(null);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swapTab = useAppSelector((state) => state.tradeAssets[assetKey]);
  const wallet = useAppSelector((state) => state.wallet);
  const chains = useAppSelector((state) => state.chains.chains);
  const [localAmount, setLocalAmount] = useState(swapTab.amount || "");
  const t = useTranslations();

  useEffect(() => {
    dispatch(setTokenPickerOpen(showModal));
  }, [dispatch, showModal]);

  const matchedWalletToken = useMemo(
    () =>
      assetKey === "swapFrom"
        ? findWalletTokenForTradeSelection(
            wallet.walletAssets,
            chains,
            swapTab.contractAddress,
            swapTab.chainId
          )
        : null,
    [assetKey, wallet.walletAssets, chains, swapTab.contractAddress, swapTab.chainId]
  );

  const showBalancePresets = Boolean(
    assetKey === "swapFrom" &&
      wallet.walletAddress &&
      matchedWalletToken &&
      new BigNumber(String(matchedWalletToken.balanceFormatted || 0)).gt(0)
  );

  const usdApproxForInput = useMemo(() => {
    if (assetKey !== "swapFrom") return null;

    return usdApproxForSelection(wallet.walletAssets, chains, {
      contractAddress: swapTab.contractAddress,
      chainId: swapTab.chainId,
      amount: localAmount,
    });
  }, [
    assetKey,
    wallet.walletAssets,
    chains,
    swapTab.contractAddress,
    swapTab.chainId,
    localAmount,
  ]);

  useEffect(() => {
    setLocalAmount(
      assetKey === "swapTo" && isValidNumber(swapTab.amount)
        ? formatNumber(swapTab.amount)
        : swapTab.amount
    );
  }, [assetKey, swapTab.amount]);

  useEffect(
    () => () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    },
    []
  );

  const selectAmountPreset = useCallback(
    (fraction: number | "max") => {
      if (!matchedWalletToken || assetKey !== "swapFrom") return;

      const amountStr = amountFromBalanceFraction(
        matchedWalletToken.balanceFormatted,
        fraction,
        matchedWalletToken.decimals
      );

      if (!amountStr) return;

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      setLocalAmount(amountStr);
      dispatch(setAmount({ tabName: "swapFrom", amount: amountStr }));
      dispatch(resetRetriesCount());
    },
    [assetKey, matchedWalletToken, dispatch]
  );

  const handleAmountChange = ({ target: { value } }: ChangeEvent<HTMLInputElement>) => {
    if (AMOUNT_PATTERN.test(value) || value === "") {
      setLocalAmount(assetKey === "swapTo" && value !== "" ? formatNumber(value) : value);

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;

        if (value.length === 0 && assetKey === "swapFrom") {
          dispatch(setAmount({ tabName: assetKey, amount: "" }));
          dispatch(setAmount({ tabName: "swapTo", amount: "" }));
        }

        dispatch(setAmount({ tabName: assetKey, amount: value }));
        dispatch(resetRetriesCount());
      }, AMOUNT_DEBOUNCE_MS);
    }
  };

  const interactWithTab = (event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault();
    if (swapTab.contractAddress === null) {
      setShowModal(true);
    } else if (amountInputRef.current) {
      amountInputRef.current.focus();
    }
  };

  const closeAssetsModal = useCallback(() => {
    setShowModal(false);
  }, []);

  const onSelectTokenClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setShowModal((prev) => !prev);
  };

  return (
    <div className="trading-tab-container" onClick={interactWithTab}>
      <div className="h-full">
        <div className="relative top-[30%] w-max">
          <button
            type="button"
            className="select-token-btn"
            onClick={onSelectTokenClick}
            data-tour={assetKey === "swapFrom" ? "swap-from-token" : "swap-to-token"}
          >
            {swapTab.contractAddress !== null ? (
              <div className="flex items-center">
                <ImageWithSkeleton
                  className="rounded-full"
                  src={swapTab.logoUrl}
                  alt={swapTab.symbol ? `${swapTab.symbol} logo` : "Asset logo"}
                  width={32}
                  height={32}
                  priority
                />
                <span className="st-btn-txt pl-2">
                  {swapTab.symbol && swapTab.symbol.toUpperCase()}{" "}
                </span>
                <ChevronRightIcon />
              </div>
            ) : (
              <>
                <span className="st-btn-txt pl-2">{t("select.token")}</span>
                <ChevronRightIcon />
              </>
            )}
          </button>

          {usdApproxForInput !== null && (
            <div
              className="ttc-usd-approx ttc-usd-approx--under-token"
              onClick={(event) => event.stopPropagation()}
            >
              {t("swapTrading.usdApprox", {
                value: formatNumber(usdApproxForInput.toString()),
              })}
            </div>
          )}

          {showModal && (
            <div className="absolute z-10 left-[0] top-[-10px]">
              <SwapAssetsModal assetKey={assetKey} closeModalEvent={closeAssetsModal} />
            </div>
          )}
        </div>
      </div>

      <div className="ttc-r-section">
        <div className="ttc-r-top-row">
          {showBalancePresets && (
            <div
              className="ttc-pct-floating ttc-pct-floating--action-row"
              onClick={(event) => event.stopPropagation()}
            >
              {BALANCE_PRESETS.map(({ fraction, label }) => (
                <button
                  key={label}
                  type="button"
                  className="ttc-pct-btn"
                  onClick={() => selectAmountPreset(fraction)}
                >
                  {t(label)}
                </button>
              ))}
            </div>
          )}

          <div className="ttc-action-type">
            <span>{actionTypeTitle}</span>
          </div>
        </div>

        <div data-tour={assetKey === "swapFrom" ? "swap-from-amount" : undefined}>
          <input
            type="text"
            id={`amount-${assetKey}`}
            name={`amount-${assetKey}`}
            className={`ttc-amount-input ${assetKey === "swapTo" && "cursor-default"}`}
            ref={amountInputRef}
            value={localAmount}
            placeholder="0"
            inputMode="decimal"
            pattern="[0-9]*\.?[0-9]*"
            autoComplete="off"
            onClick={(event) => event.stopPropagation()}
            readOnly={assetKey === "swapTo"}
            onChange={handleAmountChange}
          />
        </div>
      </div>
    </div>
  );
};

export default TradingTab;
