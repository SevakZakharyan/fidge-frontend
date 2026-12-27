import Image from "next/image";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { CHAIN_TYPES } from "@/components/header/connected-wallet/chain-types";
import DisconnectButton from "@/components/header/connected-wallet/DisconnectButton";
import type { WalletPanelProps } from "@/components/header/connected-wallet/wallet-panel-props";
import WalletAccountList from "@/components/header/connected-wallet/WalletAccountList";
import WalletAddressRow from "@/components/header/connected-wallet/WalletAddressRow";
import WalletBalance from "@/components/header/connected-wallet/WalletBalance";
import WalletTabs from "@/components/header/connected-wallet/WalletTabs";
import ChevronDownIcon from "@/components/icons/ChevronDownIcon";
import type { ChainType } from "@/redux/features/walletSlice";
import { shortenAddress } from "@/utils/shorten-address";

const CollapsibleSection = ({ title, children }: { title: string; children: ReactNode }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <button
        type="button"
        className="flex w-full items-center justify-between rounded-xl border border-[#DED5F6] bg-[#F7F5FD] px-3 py-2 text-left dark:border-[#333755] dark:bg-[#17192A]"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
      >
        <span className="font-inter text-xs font-medium uppercase tracking-wider text-[#858799]">
          {title}
        </span>
        <ChevronDownIcon size={18} isFlipped={isExpanded} />
      </button>
      {isExpanded && <div className="mt-2 space-y-2">{children}</div>}
    </>
  );
};

type AccountSwitcherProps = Pick<
  WalletPanelProps,
  "address" | "accounts" | "activeChainType" | "onSelectChainType"
>;

const AccountSwitcher = ({
  address,
  accounts,
  activeChainType,
  onSelectChainType,
}: AccountSwitcherProps) => {
  const t = useTranslations("wallet");
  const [isExpanded, setIsExpanded] = useState(false);
  const { icon, label } = CHAIN_TYPES[activeChainType];

  const selectChainType = (chainType: ChainType) => {
    setIsExpanded(false);
    onSelectChainType(chainType);
  };

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#DED5F6] bg-[#F7F5FD] px-3 py-2.5 text-left dark:border-[#333755] dark:bg-[#1A1C2B]"
        aria-expanded={isExpanded}
      >
        <div className="min-w-0 flex-1">
          <div className="text-xs font-inter font-medium uppercase tracking-wider text-[#858799]">
            {t("accounts")}
          </div>
          <div className="mt-0.5 flex items-center gap-2">
            <Image src={icon} width={20} height={20} alt="" className="rounded-full shrink-0" />
            <span className="truncate font-inter text-sm text-[#333755] dark:text-[#ECF1F0]">
              {label}
              <span className="text-[#9496A8] dark:text-[#5C5F77]"> · </span>
              <span className="text-[#707388]">{shortenAddress(address)}</span>
            </span>
          </div>
        </div>
        <ChevronDownIcon size={20} isFlipped={isExpanded} />
      </button>
      {isExpanded && (
        <div className="pt-2">
          <WalletAccountList
            accounts={accounts}
            activeChainType={activeChainType}
            onSelect={selectChainType}
          />
        </div>
      )}
    </div>
  );
};

/** Everything except the active tab starts collapsed, which leaves the list as much room as possible. */
const WalletPanelMobile = ({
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
    <div className="flex h-full min-h-0 flex-1 flex-col px-4 pb-2 pt-2">
      <div className="shrink-0 pb-2.5">
        {hasSeveralAccounts && (
          <AccountSwitcher
            address={address}
            accounts={accounts}
            activeChainType={activeChainType}
            onSelectChainType={onSelectChainType}
          />
        )}

        <div className="pb-3 pt-2">
          <CollapsibleSection title={t("overview")}>
            <div className="rounded-2xl border border-[#DED5F6] bg-[#F7F5FD] p-3 dark:border-[#333755] dark:bg-[#17192A]">
              <span className="font-inter text-xs uppercase tracking-wider text-[#858799]">
                {t("own.on")}
              </span>
              <p className="mt-1 font-inter text-base font-semibold text-[#333755] dark:text-[#ECF1F0]">
                {shortenAddress(address)}
              </p>
            </div>

            <div className="h-12 w-full rounded-2xl border border-[#DED5F6] bg-[#F0ECF9] px-3 py-2 dark:border-[#333755] dark:bg-[#1A1D2E]">
              <div className="font-inter text-lg font-semibold text-[#5C2FD3] dark:text-[#ECF1F0]">
                <WalletBalance balance={balance} skeletonHeight={20} />
              </div>
            </div>
          </CollapsibleSection>
        </div>

        <WalletTabs
          activeTab={activeTab}
          onChange={onTabChange}
          className="border-[#DED5F6] bg-[#F7F5FD] dark:border-[#333755] dark:bg-[#17192A]"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-style-1 pr-1">
        {children}
      </div>

      <div className="shrink-0 pt-2">
        <CollapsibleSection title={t("quickActions")}>
          <WalletAddressRow
            address={address}
            chainType={hasSeveralAccounts ? activeChainType : null}
          />
          <DisconnectButton onClick={onDisconnect} />
        </CollapsibleSection>
      </div>
    </div>
  );
};

export default WalletPanelMobile;
