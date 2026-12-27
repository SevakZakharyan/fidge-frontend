import { useTranslations } from "next-intl";

import { setCrossChainReceiverAddress } from "@/redux/features/tradeSwapSettingsSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { SOLANA_CHAIN_ID } from "@/shared";

interface CrossChainReceiverFieldProps {
  destinationChainId: number | null;
  isInvalid: boolean;
}

const CrossChainReceiverField = ({
  destinationChainId,
  isInvalid,
}: CrossChainReceiverFieldProps) => {
  const dispatch = useAppDispatch();
  const t = useTranslations();
  const receiverAddress = useAppSelector(
    (state) => state.tradeSwapSettings.crossChainReceiverAddress
  );

  return (
    <div className="sw-receiver-field">
      <label htmlFor="cross-chain-receiver-address">{t("crossChainReceiverLabel")}</label>
      <input
        id="cross-chain-receiver-address"
        name="crossChainReceiverAddress"
        type="text"
        autoComplete="off"
        spellCheck={false}
        className={`sw-receiver-input ${isInvalid ? "sw-receiver-input--invalid" : ""}`}
        placeholder={
          destinationChainId === SOLANA_CHAIN_ID
            ? t("crossChainReceiverPlaceholderSolana")
            : t("crossChainReceiverPlaceholderEvm")
        }
        value={receiverAddress}
        onChange={(event) => dispatch(setCrossChainReceiverAddress(event.target.value))}
      />
    </div>
  );
};

export default CrossChainReceiverField;
