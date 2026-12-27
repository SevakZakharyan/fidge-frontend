"use client";

import "@/styles/components/header/select-chain.css";
import { Chain } from "@/shared";
import { AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useDispatch } from "react-redux";

import MobilePopupContainer from "@/components/popups/MobilePopupContainer";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import { setChain } from "@/redux/features/tradeChainSlice";
import { useAppSelector } from "@/redux/hooks";
import SelectChainModalDesktop from "@/components/header/SelectChainModalDesktop";
import { clearData } from "@/redux/features/tradeAssetsSlice";
import { useTranslations } from "next-intl";
import useNetworkPickerTriggerWidth, {
  chainDisplayLabel,
} from "@/hooks/useNetworkPickerTriggerWidth";

const SelectChainBtn = ({
  chains,
  compactMobile = false,
}: {
  chains: Chain[];
  compactMobile?: boolean;
}) => {
  const dispatch = useDispatch();
  const chainLocalId = useAppSelector((state) => state.tradeChain.chainLocalId);
  const tradeDetails = useAppSelector((state) => state.tradeAssets);
  // A ref, so the effect below runs when the network changes and not on every token selection.
  const tradeDetailsRef = useRef(tradeDetails);
  tradeDetailsRef.current = tradeDetails;
  const selectedChain = chains.find((chain) => chain.chainLocalId === chainLocalId) as Chain;
  const [modalIsOpened, setModalIsOpened] = useState(false);
  const screenWidth = useScreenWidth();
  const isCompact = compactMobile && (screenWidth === 0 || screenWidth <= MOBILE_MAX_WIDTH);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const t = useTranslations();

  const selectChain = (cgChainLocalId: string) => {
    dispatch(setChain({ chainLocalId: cgChainLocalId }));
    setModalIsOpened(false);
  };

  useEffect(() => {
    const newChain = chains.find((chain) => chain.chainLocalId === chainLocalId);
    // chainId === -1 means "All Networks" — never clear tokens in that case
    if (!newChain || newChain.chainId === -1) return;

    const chainNumericId = newChain.chainId;
    const current = tradeDetailsRef.current;
    const from = current.swapFrom;
    const to = current.swapTo;
    const fromSet = Boolean(from.contractAddress);
    const toSet = Boolean(to.contractAddress);
    const fromCid = from.chainId;
    const toCid = to.chainId;

    if (fromSet && toSet && fromCid != null && toCid != null && fromCid !== toCid) {
      return;
    }

    if (fromSet && !toSet && fromCid != null && fromCid !== chainNumericId) {
      return;
    }

    if (toSet && !fromSet && toCid != null && toCid !== chainNumericId) {
      return;
    }

    if (from.chainId && from.chainId !== chainNumericId) {
      dispatch(clearData({ tabName: "swapFrom" }));
    }

    if (to.chainId && to.chainId !== chainNumericId) {
      dispatch(clearData({ tabName: "swapTo" }));
    }
  }, [chainLocalId, chains, dispatch]);

  const getLabel = useCallback((chain: Chain) => chainDisplayLabel(chain, t("networks.all")), [t]);
  const isFixedWidth = !isCompact;
  const { labelWidth, triggerWidth, measureLabels } = useNetworkPickerTriggerWidth(
    chains,
    getLabel
  );
  const containerStyle =
    isFixedWidth && triggerWidth != null
      ? ({ "--select-chain-width": `${triggerWidth}px` } as CSSProperties)
      : undefined;

  return (
    <div
      className={`select-chain-container${isCompact ? " select-chain-container--compact" : ""}${isFixedWidth && triggerWidth != null ? " select-chain-container--fixed" : ""}`}
      style={containerStyle}
    >
      {isFixedWidth && measureLabels}
      <button
        className={
          isCompact
            ? "select-chain-trigger-compact flex h-11 w-11 items-center justify-center rounded-lg outline-0"
            : "flex w-full items-center justify-between gap-1 outline-0 px-2.5 py-1.5 sm:gap-2 sm:px-6 sm:py-2.5"
        }
        ref={buttonRef}
        onClick={() => setModalIsOpened(!modalIsOpened)}
      >
        {isCompact ? (
          selectedChain?.logoUrl && (
            <Image
              src={selectedChain.logoUrl}
              alt={getLabel(selectedChain)}
              height={28}
              width={28}
              sizes="28px"
              className="h-7 w-7 shrink-0 rounded-full object-contain"
              priority
            />
          )
        ) : (
          <>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {selectedChain?.logoUrl && (
                <Image
                  src={selectedChain.logoUrl}
                  alt={getLabel(selectedChain)}
                  height={28}
                  width={28}
                  sizes="28px"
                  className="shrink-0 rounded-full object-contain"
                  priority
                />
              )}
              <span
                className="hidden sm:block chain-name-txt select-chain-trigger-label"
                style={isFixedWidth && labelWidth != null ? { width: labelWidth } : undefined}
              >
                {getLabel(selectedChain)}
              </span>
            </span>
            <svg
              width={24}
              height={24}
              viewBox="0 0 24 24"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
              className="select-chain-trigger-chevron dark:text-white text-[#A58DE7]"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M16.0672 10.0778C16.3597 10.3712 16.359 10.846 16.0657 11.1385L12.5357 14.6585C12.243 14.9504 11.7692 14.9504 11.4765 14.6585L7.94652 11.1385C7.65322 10.846 7.65254 10.3712 7.94502 10.0778C8.2375 9.78454 8.71237 9.78386 9.00568 10.0763L12.0061 13.0683L15.0066 10.0763C15.2999 9.78386 15.7747 9.78454 16.0672 10.0778Z"
              />
            </svg>
          </>
        )}
      </button>

      {modalIsOpened && screenWidth <= MOBILE_MAX_WIDTH && (
        <AnimatePresence>
          <MobilePopupContainer onClose={() => setModalIsOpened(false)} buttonRef={buttonRef}>
            <div className="pb-3">
              <span className="dark:text-[#ECF1F0] text-[#333755] font-semibold font-inter text-lg">
                {t("network.select")}
              </span>
            </div>

            <div className="h-[80vh] overflow-y-scroll w-full">
              <ul className="flex flex-col gap-5 pb-2 ">
                {chains.map((chain) => (
                  <li
                    key={chain.chainLocalId}
                    onClick={() => selectChain(chain.chainLocalId)}
                    className={`flex gap-4 items-center hover:bg-[#EFEAFB] hover:dark:bg-[#1F2133] p-2 rounded-lg${chain.chainLocalId === chainLocalId ? " is-selected" : ""}`}
                  >
                    <Image
                      src={chain.logoUrl}
                      alt="chain logo"
                      width={36}
                      height={36}
                      sizes="36px"
                    />
                    <span className="chain-name-txt">{getLabel(chain)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </MobilePopupContainer>
        </AnimatePresence>
      )}

      {modalIsOpened && screenWidth > MOBILE_MAX_WIDTH && (
        <>
          <SelectChainModalDesktop
            buttonRef={buttonRef}
            closeModalEvent={() => setModalIsOpened(false)}
          >
            <ul>
              {chains.map((chain) => (
                <li
                  key={chain.chainLocalId}
                  onClick={() => selectChain(chain.chainLocalId)}
                  className={`flex gap-2${chain.chainLocalId === chainLocalId ? " is-selected" : ""}`}
                >
                  <Image src={chain.logoUrl} alt="chain logo" width={24} height={24} sizes="24px" />
                  <span className="chain-name-txt">{getLabel(chain)}</span>
                </li>
              ))}
            </ul>
          </SelectChainModalDesktop>
        </>
      )}
    </div>
  );
};

export default SelectChainBtn;
