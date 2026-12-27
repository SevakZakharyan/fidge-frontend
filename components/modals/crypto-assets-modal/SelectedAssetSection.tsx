import { useTranslations } from "next-intl";

import ImageWithSkeleton from "@/components/images/ImageWithSkeleton";
import CopyableAddress from "@/components/modals/crypto-assets-modal/CopyableAddress";
import { useAppSelector } from "@/redux/hooks";
import { formatNumber } from "@/utils/number-format";
import { findWalletTokenForTradeSelection } from "@/utils/wallet-token-for-trade";

export interface SelectedAsset {
  logoUrl: string | null;
  symbol: string | null;
  contractAddress: string | null;
  chainId?: number | null;
  chainLogoUrl?: string | null;
}

interface SelectedAssetSectionProps {
  asset: SelectedAsset;
  onClear?: () => void;
}

/** Shows the current token, with the user's balance of it. */
const SelectedAssetSection = ({ asset, onClear }: SelectedAssetSectionProps) => {
  const t = useTranslations();
  const walletAssets = useAppSelector((state) => state.wallet.walletAssets);
  const chains = useAppSelector((state) => state.chains.chains);
  const walletToken = findWalletTokenForTradeSelection(
    walletAssets,
    chains,
    asset.contractAddress,
    asset.chainId
  );

  return (
    <div className="cm-selected-section shrink-0">
      <span className="cm-selected-label">{t("selected")}</span>
      <div className="cm-selected-row">
        <div className="flex gap-2 items-center min-w-0">
          <div className="relative shrink-0">
            <ImageWithSkeleton
              className="rounded-full"
              src={asset.logoUrl}
              alt={asset.symbol ?? ""}
              width={36}
              height={36}
            />
            {asset.chainLogoUrl && (
              <div className="asset-platform-icon">
                <ImageWithSkeleton
                  className="rounded-full"
                  src={asset.chainLogoUrl}
                  alt="chain"
                  width={16}
                  height={16}
                />
              </div>
            )}
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="cm-name-txt truncate">{asset.symbol?.toUpperCase()}</span>
              {asset.contractAddress && asset.contractAddress !== "native" && (
                <div className="cm-symbol-txt">
                  <CopyableAddress contractAddress={asset.contractAddress} />
                </div>
              )}
            </div>
            {walletToken && (
              <div
                className="flex shrink-0 items-center gap-1.5 text-xs text-[#707388] dark:text-[#858798]"
                title={`$${formatNumber(walletToken.usdValue)} · ${formatNumber(walletToken.balanceFormatted)}`}
              >
                <span className="text-sm font-medium tabular-nums">
                  ${formatNumber(walletToken.usdValue)}
                </span>
                <span className="select-none opacity-40" aria-hidden>
                  ·
                </span>
                <span className="tabular-nums">{formatNumber(walletToken.balanceFormatted)}</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <svg
            className="cm-selected-check"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4 10.5L8 14.5L16 6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {onClear && (
            <button className="cm-selected-clear" onClick={onClear} aria-label="Deselect token">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 4L4 12M4 4L12 12"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SelectedAssetSection;
