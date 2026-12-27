import { Skeleton } from "@mui/material";
import { useTranslations } from "next-intl";
import { memo } from "react";

import StarIcon from "@/components/icons/StarIcon";
import ImageWithSkeleton from "@/components/images/ImageWithSkeleton";
import CopyableAddress from "@/components/modals/crypto-assets-modal/CopyableAddress";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import type { WalletToken } from "@/redux/features/walletSlice";
import type Asset from "@/types/asset";
import { formatNumber } from "@/utils/number-format";

interface AssetItemProps {
  asset: Asset;
  /** The user's holding of this token. */
  walletToken: WalletToken | undefined;
  /** Shown on the token logo, to tell tokens of several networks apart. */
  chainLogoUrl: string | undefined;
  isSelected: boolean;
  /** Why the token cannot be selected, or `null` when it can. */
  disabledReason: string | null;
  onSelect: (asset: Asset) => void;
  onToggleFavorite: (asset: Asset) => void;
}

const AssetItem = ({
  asset,
  walletToken,
  chainLogoUrl,
  isSelected,
  disabledReason,
  onSelect,
  onToggleFavorite,
}: AssetItemProps) => {
  const t = useTranslations();
  const screenWidth = useScreenWidth();
  const isMobile = screenWidth > 0 && screenWidth <= MOBILE_MAX_WIDTH;
  const name = asset.name?.trim();
  const symbol = asset.symbol?.trim();
  const isDisabled = disabledReason !== null;
  const select = isDisabled ? undefined : () => onSelect(asset);

  return (
    <li
      role="option"
      aria-selected={isSelected}
      aria-disabled={isDisabled || undefined}
      className={`cm-asset-li${isSelected ? " cm-asset-li--selected" : ""}${isDisabled ? " opacity-40 cursor-not-allowed" : ""}`}
      title={disabledReason ?? undefined}
      onClick={select}
    >
      <div className="flex gap-2 items-center">
        <div className="relative">
          <ImageWithSkeleton
            className="rounded-full"
            src={asset.logoSrc}
            alt={name}
            width={40}
            height={40}
          />
          {chainLogoUrl && (
            <div className="asset-platform-icon">
              <ImageWithSkeleton
                className="rounded-full"
                src={chainLogoUrl}
                alt={asset.platform}
                width={20}
                height={20}
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1">
          {name ? (
            <div className="cm-name-txt">{name}</div>
          ) : (
            <Skeleton animation="wave" width={120} />
          )}
          <div className="cm-symbol-txt flex items-center gap-1 flex-wrap">
            {symbol ? (
              <span className="break-all">{symbol.toLocaleUpperCase()}</span>
            ) : (
              <Skeleton animation="wave" width={60} />
            )}
            {asset.contractAddress !== "native" && (
              <CopyableAddress
                contractAddress={asset.contractAddress}
                onMobileCopy={isMobile ? select : undefined}
              />
            )}
          </div>
          {isDisabled && (
            <span className="text-[11px] leading-tight text-[#858798]">{disabledReason}</span>
          )}
        </div>
      </div>

      <div className="flex">
        {walletToken && (
          <div className="flex flex-col pr-1.5 text-right text-[#707388] dark:text-[#858798]">
            <span className="text-sm">${formatNumber(walletToken.usdValue)}</span>
            <span className="text-xs">{formatNumber(walletToken.balanceFormatted)}</span>
          </div>
        )}

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onToggleFavorite(asset);
          }}
          aria-label={asset.starredByUser ? t("favorites.remove") : t("favorites.add")}
        >
          {asset.starredByUser ? (
            <ImageWithSkeleton
              className="rounded-full"
              src="/icons/assets/favorite-active-asset.svg"
              alt=""
              width={32}
              height={32}
            />
          ) : (
            <StarIcon className="text-[#7D59DC] dark:text-[#45239E]" />
          )}
        </button>
      </div>
    </li>
  );
};

export default memo(AssetItem);
