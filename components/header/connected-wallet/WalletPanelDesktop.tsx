import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { CHAIN_TYPES } from "@/components/header/connected-wallet/chain-types";
import DisconnectButton from "@/components/header/connected-wallet/DisconnectButton";
import type { WalletPanelProps } from "@/components/header/connected-wallet/wallet-panel-props";
import WalletAccountList from "@/components/header/connected-wallet/WalletAccountList";
import WalletAddressRow from "@/components/header/connected-wallet/WalletAddressRow";
import WalletBalance from "@/components/header/connected-wallet/WalletBalance";
import WalletTabs from "@/components/header/connected-wallet/WalletTabs";
import { shortenAddress } from "@/utils/shorten-address";

const CARD_CLASS =
  "flex min-h-0 flex-col rounded-[24px] border border-[#DCCFF8] bg-white/95 p-5 backdrop-blur-sm dark:border-[#383A58] dark:bg-[#14182B]/95";
const LABEL_CLASS =
  "text-[11px] font-medium uppercase tracking-[0.16em] text-[#8A79C6] dark:text-[#9E8DC9]";

const WalletPanelDesktop = ({
  address,
  balance,
  accounts,
  activeChainType,
  activeTab,
  onTabChange,
  onSelectChainType,
  onDisconnect,
  children,
}: WalletPanelProps) => {
  const t = useTranslations("wallet");
  const hasSeveralAccounts = accounts.length > 1;

  return (
    <div className="relative h-[700px] max-h-[84vh] w-[880px] max-w-[94vw] overflow-hidden rounded-[30px] border border-[#DACCF8] bg-gradient-to-b from-[#FBF8FF] via-[#F5EEFF] to-[#F8F3FF] p-5 shadow-[0_24px_80px_rgba(92,47,211,0.22)] dark:border-[#2E2B4A] dark:from-[#0F1121] dark:via-[#12162A] dark:to-[#101322] dark:shadow-[0_24px_80px_rgba(5,7,16,0.65)]">
      <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-[#C9B2FF] opacity-40 blur-3xl dark:bg-[#7A57D8] dark:opacity-25" />
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-[#E8DDFF] opacity-60 blur-3xl dark:bg-[#5C2FD3] dark:opacity-20" />

      <div className="relative z-10 grid h-full min-h-0 grid-cols-[320px_1fr] gap-4">
        <motion.div
          className={CARD_CLASS}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="rounded-2xl bg-gradient-to-br from-[#C9B2FF] via-[#8A66E7] to-[#5C2FD3] p-[1.5px] shadow-[0_10px_22px_rgba(92,47,211,0.28)]">
                  <div className="flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#F8F3FF] dark:bg-[#15182A]">
                    <Image src="/icons/user-wallet.svg" width={30} height={30} alt="" />
                  </div>
                </div>
                <div className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#F8F3FF] bg-[#4CAF50] dark:border-[#15182A]" />
              </div>
              <div>
                <span className={LABEL_CLASS}>{t("overview")}</span>
                <p className="mt-1 text-xl font-semibold text-[#2E3150] dark:text-[#ECF1F0]">
                  {shortenAddress(address)}
                </p>
              </div>
            </div>
            {accounts.length > 0 && (
              <div className="flex items-center rounded-full border border-[#DED5F6] bg-white/80 p-1 dark:border-[#333755] dark:bg-[#1A1D30]">
                {accounts.map(({ chainType }, index) => (
                  <div
                    key={chainType}
                    className={`h-6 w-6 overflow-hidden rounded-full border border-white bg-[#F0ECF9] dark:border-[#23263B] dark:bg-[#24273B] ${index > 0 ? "-ml-1.5" : ""}`}
                  >
                    <Image
                      src={CHAIN_TYPES[chainType].icon}
                      width={24}
                      height={24}
                      alt={CHAIN_TYPES[chainType].label}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 rounded-2xl border border-[#D9CCF7] bg-gradient-to-b from-[#F4ECFF] to-[#FBF8FF] p-4 dark:border-[#353A57] dark:from-[#1F2240] dark:to-[#171B2E]">
            <span className={LABEL_CLASS}>{t("totalBalance")}</span>
            <div className="mt-1 font-inter text-[30px] font-semibold leading-[1.15] text-[#5C2FD3] dark:text-[#F2ECFF]">
              <WalletBalance balance={balance} skeletonHeight={34} />
            </div>
          </div>

          {hasSeveralAccounts && (
            <div className="mt-4">
              <div className="mb-2 text-xs font-inter font-medium uppercase tracking-wider text-[#858799]">
                {t("accounts")}
              </div>
              <WalletAccountList
                accounts={accounts}
                activeChainType={activeChainType}
                onSelect={onSelectChainType}
              />
            </div>
          )}

          <div className="mt-auto space-y-2.5 pt-4">
            <WalletAddressRow
              address={address}
              chainType={hasSeveralAccounts ? activeChainType : null}
            />
            <DisconnectButton onClick={onDisconnect} />
          </div>
        </motion.div>

        <motion.div
          className={CARD_CLASS}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.24, ease: "easeOut", delay: 0.04 }}
        >
          <WalletTabs
            activeTab={activeTab}
            onChange={onTabChange}
            className="shrink-0 border-[#D9CCF7] bg-[#F4EEFF] dark:border-[#353A57] dark:bg-[#1A1E33]"
          />
          <div className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-style-1 pr-1.5">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default WalletPanelDesktop;
