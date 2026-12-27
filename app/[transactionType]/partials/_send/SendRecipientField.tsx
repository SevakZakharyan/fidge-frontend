import { useTranslations } from "next-intl";
import type { ChangeEvent } from "react";

import { SOLANA_CHAIN_ID } from "@/shared";
import type { RecipientAddressValidation } from "@/utils/cross-chain-receiver-address";

interface SendRecipientFieldProps {
  address: string;
  onChange: (address: string) => void;
  validation: RecipientAddressValidation;
  /** Chain of the selected token. */
  chainId: number | undefined;
}

const SendRecipientField = ({
  address,
  onChange,
  validation,
  chainId,
}: SendRecipientFieldProps) => {
  const t = useTranslations();
  const isSolana = chainId === SOLANA_CHAIN_ID;

  const getErrorMessage = (): string | null => {
    if (validation.ok || validation.reason === "empty") return null;
    if (validation.reason === "invalid") return t("SendTab.invalidAddress");

    return t(isSolana ? "SendTab.solanaAddressRequired" : "SendTab.evmAddressRequired");
  };

  const getPlaceholder = (): string => {
    if (chainId === undefined) return t("SendTab.enterAddress");

    return t(isSolana ? "crossChainReceiverPlaceholderSolana" : "crossChainReceiverPlaceholderEvm");
  };

  const changeAddress = ({ target: { value } }: ChangeEvent<HTMLInputElement>) => {
    if (!/\s/.test(value)) onChange(value);
  };

  const errorMessage = getErrorMessage();

  return (
    <div className={`st-address-section${errorMessage ? " st-address-section--invalid" : ""}`}>
      <span className="st-address-label dark:text-[#999baa] text-[#707388]">{t("To")}:</span>
      <div className="st-address-field flex-1 min-w-0">
        <input
          className={`st-address-inp${errorMessage ? " st-address-inp--invalid" : ""}`}
          type="text"
          value={address}
          placeholder={getPlaceholder()}
          onChange={changeAddress}
          spellCheck={false}
          autoComplete="off"
        />
        {errorMessage && (
          <p className="st-address-error" role="alert">
            {errorMessage}
          </p>
        )}
      </div>
    </div>
  );
};

export default SendRecipientField;
