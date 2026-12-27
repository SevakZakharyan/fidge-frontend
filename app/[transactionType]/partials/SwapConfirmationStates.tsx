import { useTranslations } from "next-intl";
import Image from "next/image";

import { setDefaultState, type SwapState } from "@/redux/features/confirmedSwapSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { formatNumber } from "@/utils/number-format";

const PENDING_BUTTON_CLASS = "bg-[#2E324D26] dark:bg-[#2E324D] dark:text-[#F7F5FD] text-[#333755]";

/** How each state is shown, and what its button says. */
const STATE_VIEWS = {
  loading: {
    icon: null,
    titleKey: "SwapConfirmation.status.loading",
    buttonKey: "Cancel",
    buttonClass: PENDING_BUTTON_CLASS,
  },
  requested: {
    icon: null,
    titleKey: "SwapConfirmation.status.processing",
    buttonKey: "Cancel",
    buttonClass: PENDING_BUTTON_CLASS,
  },
  success: {
    icon: "/icons/common/succeeded-mark.svg",
    titleKey: "SwapConfirmation.status.submitted",
    buttonKey: "gotIt",
    buttonClass: "bg-[#287B3E26] dark:bg-[#37A7571A] dark:text-[#37A757] text-[#287B3E]",
  },
  error: {
    icon: "/icons/common/error-mark.svg",
    titleKey: "SwapConfirmation.status.error",
    buttonKey: "Close",
    buttonClass: "bg-[#B2223426] dark:bg-[#E3425D1A] dark:text-[#E3425D] text-[#B22234]",
  },
};

const TokenAmount = ({
  logoUrl,
  symbol,
  amount,
}: {
  logoUrl: string;
  symbol: string;
  amount: string;
}) => (
  <div className="flex gap-2">
    <Image src={logoUrl} width={24} height={24} alt="" />
    <span className="text-lg font-inter text-[#333755] dark:text-[#EBEBEE]">
      {amount ? formatNumber(amount) : "0.00"} {symbol.toUpperCase()}
    </span>
  </div>
);

interface SwapConfirmationStatesProps {
  state: NonNullable<SwapState["state"]>;
  /** Details from the wallet, shown instead of the general title. */
  message: string;
}

const SwapConfirmationStates = ({ state, message }: SwapConfirmationStatesProps) => {
  const t = useTranslations();
  const dispatch = useAppDispatch();
  const { swapFrom, swapTo } = useAppSelector((reduxState) => reduxState.tradeAssets);
  const { icon, titleKey, buttonKey, buttonClass } = STATE_VIEWS[state];
  const hasPair = Boolean(swapFrom.logoUrl && swapFrom.symbol && swapTo.logoUrl && swapTo.symbol);

  return (
    <div className="w-[95vw] sm:w-[520px] min-h-[396px] border rounded-lg bg-[#F7F5FD99] border-[#8D6DE026] dark:bg-[#1A1C2B66] dark:border-[#FFFFFF0D] p-6">
      <div
        className={`w-full pt-20${hasPair ? "" : " flex flex-col justify-between min-h-[320px]"}`}
      >
        <div className="flex w-full items-center flex-col">
          <div className="w-14 h-14 flex items-center justify-center">
            {icon ? (
              <Image src={icon} alt="" width={64} height={64} />
            ) : (
              <div className="w-14 h-14 rounded-full border-4 border-[#DED5F6] dark:border-[#2E1F6A] border-t-[#5C2FD3] dark:border-t-[#9578E2] animate-spin" />
            )}
          </div>

          <div className="pt-6 text-center w-full break-words [overflow-wrap:anywhere]">
            <span className="text-[#333755] dark:text-[#EBEBEE] font-inter sm:text-2xl text-lg">
              {message || t(titleKey)}
            </span>
          </div>
        </div>

        {hasPair && (
          <div className="pt-10 flex justify-center sm:gap-6 sm:flex-row flex-col items-center gap-3">
            <TokenAmount
              logoUrl={swapFrom.logoUrl ?? ""}
              symbol={swapFrom.symbol ?? ""}
              amount={swapFrom.amount}
            />
            <Image
              className="sm:rotate-0 rotate-90"
              src="/icons/common/right-gray-arrow.svg"
              alt=""
              width={24}
              height={24}
            />
            <TokenAmount
              logoUrl={swapTo.logoUrl ?? ""}
              symbol={swapTo.symbol ?? ""}
              amount={swapTo.amount}
            />
          </div>
        )}

        <div className={`pt-10${state === "requested" ? " pointer-events-none opacity-50" : ""}`}>
          <button
            type="button"
            className={`w-full py-3 px-6 rounded-lg ${buttonClass}`}
            onClick={() => dispatch(setDefaultState())}
          >
            {t(buttonKey)}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SwapConfirmationStates;
