import { Tooltip } from "@mui/material";
import { useTranslations } from "next-intl";

import ImageWithSkeleton from "@/components/images/ImageWithSkeleton";
import { favoriteAssetKey } from "@/hooks/useFavoriteAssets";
import { useAppSelector } from "@/redux/hooks";
import { ALL_NETWORKS_LOCAL_ID } from "@/shared";
import type Asset from "@/types/asset";
import { shortenAddress } from "@/utils/shorten-address";

const MAX_SHOWN_FAVORITES = 6;
const TOOLTIP_SLOT_PROPS = {
  tooltip: {
    sx: {
      backgroundColor: "#E7E0F8",
      color: "black",
      ".dark &": { backgroundColor: "#292c44", color: "white" },
    },
  },
};

interface FavoritesSectionProps {
  favoriteAssets: Asset[];
  onSelect: (asset: Asset) => void;
  onRemove: (asset: Asset) => void;
  /** The network filter of the picker. */
  chainLocalId: string;
  /** Returns why a token cannot be selected, or `null` when it can. */
  getDisabledReason?: (asset: Asset) => string | null;
}

const FavoritesSection = ({
  favoriteAssets,
  onSelect,
  onRemove,
  chainLocalId,
  getDisabledReason,
}: FavoritesSectionProps) => {
  const t = useTranslations();
  const chains = useAppSelector((state) => state.chains.chains);
  const shownFavorites = favoriteAssets
    .filter(({ platform }) => chainLocalId === ALL_NETWORKS_LOCAL_ID || platform === chainLocalId)
    .slice(0, MAX_SHOWN_FAVORITES);

  return (
    <div className="cm-favorites">
      <div className="flex gap-2 max-w-full flex-wrap overflow-hidden">
        {shownFavorites.map((asset) => {
          const disabledReason = getDisabledReason?.(asset) ?? null;
          const isDisabled = disabledReason !== null;
          const chain = chains[asset.platform];

          return (
            <Tooltip
              key={favoriteAssetKey(asset)}
              title={disabledReason ?? shortenAddress(asset.contractAddress)}
              placement="top"
              slotProps={TOOLTIP_SLOT_PROPS}
            >
              <div
                onClick={isDisabled ? undefined : () => onSelect(asset)}
                aria-disabled={isDisabled || undefined}
                className={`h-8 px-2 py-1 border border-[#DED5F6] dark:border-none bg-[#EFEAFB] dark:bg-[#24273b] rounded-[33px] justify-start items-center gap-2 inline-flex${isDisabled ? " opacity-40 cursor-not-allowed" : ""}`}
              >
                <div className="flex items-center relative">
                  <ImageWithSkeleton
                    className="rounded-full"
                    src={asset.logoSrc}
                    alt=""
                    width={24}
                    height={24}
                  />
                  {asset.contractAddress !== "native" && chain && (
                    <div className="absolute bottom-[-1px] right-[-5px] size-[14px]">
                      <ImageWithSkeleton
                        className="rounded-full border border-black"
                        src={chain.logoUrl}
                        alt={chain.name}
                        width={14}
                        height={14}
                      />
                    </div>
                  )}
                </div>

                <span className="dark:text-[#f7f5fd] text-[#333755] text-sm font-medium font-inter">
                  {asset.name}
                </span>

                <button
                  type="button"
                  className="flex h-[24px] items-center"
                  aria-label={t("favorites.remove")}
                  onClick={(event) => {
                    event.stopPropagation();
                    onRemove(asset);
                  }}
                >
                  <svg
                    aria-hidden
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    className="dark:text-[#707388] text-[#7D59DC]"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M11.1938 4.80656C11.1008 4.71356 10.9789 4.66707 10.857 4.66709C10.7352 4.66711 10.6133 4.7136 10.5204 4.80656L4.80606 10.5209C4.71308 10.6139 4.66659 10.7357 4.66659 10.8576C4.66659 10.9795 4.71308 11.1013 4.80606 11.1943C4.99203 11.3803 5.29354 11.3803 5.4795 11.1943L11.1938 5.48C11.3798 5.29404 11.3798 4.99253 11.1938 4.80656Z"
                      fill="currentColor"
                    />
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M4.80598 4.80647C4.99194 4.6205 5.29345 4.6205 5.47942 4.80647L11.1938 10.5208C11.3797 10.7068 11.3797 11.0083 11.1938 11.1943C11.0994 11.2886 10.9752 11.3351 10.8516 11.3337C10.7315 11.3323 10.6119 11.2858 10.5203 11.1943L4.80598 5.4799C4.62001 5.29394 4.62001 4.99243 4.80598 4.80647Z"
                      fill="currentColor"
                    />
                  </svg>
                </button>
              </div>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
};

export default FavoritesSection;
