import { useTranslations } from "next-intl";
import Image from "next/image";

import AppDesktopCenteredModal from "@/components/modals/AppDesktopCenteredModal";
import type Asset from "@/types/asset";
import { shortenAddress } from "@/utils/shorten-address";
import { toastError, toastSuccess } from "@/utils/toast";

interface UntrustedTokenModalProps {
  asset: Asset;
  /** Whether the token is being sold or bought. */
  sideLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks for confirmation before a token that is not in the curated catalog is selected. */
const UntrustedTokenModal = ({
  asset,
  sideLabel,
  onConfirm,
  onCancel,
}: UntrustedTokenModalProps) => {
  const t = useTranslations();
  const tokenAddress = asset.contractAddress === "native" ? null : asset.contractAddress;

  const copyAddress = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      toastSuccess(t("assetsModal.addressCopied"));
    } catch {
      toastError(t("wentWrong"));
    }
  };

  return (
    <AppDesktopCenteredModal closeModalEvent={onCancel}>
      <div className="sw-untrusted-modal">
        <div className="sw-untrusted-modal__header">
          <Image
            src="/icons/common/alert-square-error.svg"
            alt={t("Warning")}
            width={22}
            height={22}
          />
          <div className="sw-untrusted-modal__header-text">
            <div className="sw-untrusted-modal__title">{t("untrustedTokenModalTitle")}</div>
            <p className="sw-untrusted-modal__description">{t("untrustedTokenModalDescription")}</p>
          </div>
        </div>

        <div className="sw-untrusted-modal__card">
          <div className="sw-untrusted-modal__card-top">
            <span className="sw-untrusted-modal__chip">{sideLabel}</span>
            <span className="sw-untrusted-modal__symbol">
              {asset.symbol?.trim().toUpperCase() || "-"}
            </span>
          </div>

          {tokenAddress && (
            <div className="sw-untrusted-modal__address-row">
              <span className="sw-untrusted-modal__address-label">
                {t("untrustedTokenAddressLabel")}
              </span>
              <button
                type="button"
                className="sw-untrusted-modal__address-btn"
                onClick={() => copyAddress(tokenAddress)}
                title={tokenAddress}
              >
                {shortenAddress(tokenAddress)}
              </button>
            </div>
          )}
        </div>

        <p className="sw-untrusted-modal__hint">{t("untrustedTokenHint")}</p>

        <div className="sw-untrusted-modal__actions">
          <button type="button" className="sw-refresh-price-btn !h-11 !text-sm" onClick={onCancel}>
            {t("untrustedTokenSelectAnother")}
          </button>
          <button type="button" className="sw-btn !h-11 !text-sm" onClick={onConfirm}>
            {t("untrustedTokenContinue")}
          </button>
        </div>
      </div>
    </AppDesktopCenteredModal>
  );
};

export default UntrustedTokenModal;
