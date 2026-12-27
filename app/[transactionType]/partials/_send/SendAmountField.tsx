import Image from "next/image";
import { useTranslations } from "next-intl";
import { type ChangeEvent, useLayoutEffect, useRef } from "react";

const MIN_FONT_SIZE = 14;

/** Shrinks the text until the whole amount fits into the input. */
const fitFontSize = (input: HTMLInputElement): void => {
  input.style.fontSize = "";

  if (input.scrollWidth <= input.clientWidth) return;

  const fontSize = parseFloat(getComputedStyle(input).fontSize);
  const fittingSize = fontSize * (input.clientWidth / input.scrollWidth);
  input.style.fontSize = `${Math.max(fittingSize, MIN_FONT_SIZE)}px`;
};

interface SendAmountFieldProps {
  amount: string;
  onChange: (amount: string) => void;
  exceedsBalance: boolean;
  hasPresets: boolean;
  onSelectPreset: (fraction: number | "max") => void;
}

const SendAmountField = ({
  amount,
  onChange,
  exceedsBalance,
  hasPresets,
  onSelectPreset,
}: SendAmountFieldProps) => {
  const t = useTranslations();
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (inputRef.current) fitFontSize(inputRef.current);
  }, [amount]);

  const changeAmount = ({ target: { value } }: ChangeEvent<HTMLInputElement>) => {
    if (/^\d*\.?\d*$/.test(value)) onChange(value);
  };

  return (
    <div className="st-amount-inf">
      <div className="pb-10">
        <span className="st-sending-txt">{t("SendTab.youSend")}</span>
      </div>

      {hasPresets && (
        <div className="st-pct-row">
          <button type="button" className="st-pct-btn" onClick={() => onSelectPreset(0.25)}>
            {t("swapTrading.pct25")}
          </button>
          <button type="button" className="st-pct-btn" onClick={() => onSelectPreset(0.5)}>
            {t("swapTrading.pct50")}
          </button>
          <button type="button" className="st-pct-btn" onClick={() => onSelectPreset("max")}>
            {t("swapTrading.max")}
          </button>
        </div>
      )}

      <div className="st-send-amount">
        <input
          className="st-amount-inp"
          value={amount}
          placeholder="0"
          inputMode="decimal"
          autoComplete="off"
          onChange={changeAmount}
          ref={inputRef}
        />
      </div>

      {exceedsBalance && (
        <div className="dark:bg-[#EE4D3F0D] bg-[#EA2E2E1A] text-[#EA2E2E] dark:text-[#EE4D3F] py-1 px-2 rounded-full flex items-center justify-between gap-2">
          <Image
            className="hidden dark:block"
            src="/icons/common/alert-square-error.svg"
            width={24}
            height={24}
            alt=""
          />
          <Image
            className="dark:hidden"
            src="/icons/common/alert-square-error-1.svg"
            width={24}
            height={24}
            alt=""
          />
          <span>{t("insufficientFunds")}</span>
        </div>
      )}
    </div>
  );
};

export default SendAmountField;
