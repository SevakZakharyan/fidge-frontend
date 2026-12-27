import WalletListEmpty from "@/components/header/connected-wallet/WalletListEmpty";
import WalletListSkeleton from "@/components/header/connected-wallet/WalletListSkeleton";
import ImageWithSkeleton from "@/components/images/ImageWithSkeleton";
import { useAppSelector } from "@/redux/hooks";
import { formatNumber } from "@/utils/number-format";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { resolveTokenChainBadge } from "@/utils/wallet-token-chain";

const WalletAssets = ({ isInitialLoading = false }: { isInitialLoading?: boolean }) => {
  const walletAssets = useAppSelector((state) => state.wallet.walletAssets);
  const chains = useAppSelector((state) => state.chains.chains);
  const t = useTranslations();

  if (isInitialLoading) {
    return <WalletListSkeleton />;
  }

  if (walletAssets.length === 0) {
    return (
      <WalletListEmpty
        title={t("NoAssetsFound")}
        description={t("WalletNoAssets")}
        icon={
          <>
            <path d="M21 8C21 6.89543 20.1046 6 19 6H5C3.89543 6 3 6.89543 3 8V16C3 17.1046 3.89543 18 5 18H19C20.1046 18 21 17.1046 21 16V8Z" />
            <path d="M7 12H17M12 9V15" />
          </>
        }
      />
    );
  }

  return (
    <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
      {walletAssets.map((asset, index) => {
        const chainBadge = resolveTokenChainBadge(asset, chains);

        return (
          <motion.li
            key={`${asset.tokenAddress}-${asset.chainHexId}`}
            className="flex justify-between items-center py-2 gap-1.5"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, delay: Math.min(index * 0.02, 0.2) }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <div className="relative shrink-0">
                <ImageWithSkeleton
                  className="rounded-full"
                  src={asset.logo}
                  alt={asset.name}
                  width={36}
                  height={36}
                />
                {chainBadge && (
                  <div
                    className="absolute -bottom-1 -right-1 rounded-full border-2 border-white bg-white dark:border-[#14182B] dark:bg-[#14182B]"
                    title={chainBadge.name}
                  >
                    <ImageWithSkeleton
                      className="rounded-full"
                      src={chainBadge.logoUrl}
                      alt={chainBadge.name}
                      width={16}
                      height={16}
                    />
                  </div>
                )}
              </div>

              <div className="min-w-0 text-wrap">
                <div>
                  <span className="text-xs font-inter font-semibold text-[#333755] dark:text-[#ECF1F0]">
                    {asset.name}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-[#A58DE7] dark:text-[#5C5F77]">
                    {formatNumber(asset.balanceFormatted)}{" "}
                  </span>
                  <span className="text-[10px] text-[#A58DE7] dark:text-[#5C5F77]">
                    {asset.symbol}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <span className="text-[10px] text-[#707388] dark:text-[#5C5F77] text-xs">
                ${formatNumber(asset.usdValue)}
              </span>
            </div>
          </motion.li>
        );
      })}
    </motion.ul>
  );
};

export default WalletAssets;
