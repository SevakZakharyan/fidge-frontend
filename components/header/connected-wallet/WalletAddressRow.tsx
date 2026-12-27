import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { CHAIN_TYPES } from "@/components/header/connected-wallet/chain-types";
import CheckIcon from "@/components/icons/CheckIcon";
import CopyIcon from "@/components/icons/CopyIcon";
import { isDemoMode } from "@/demo/config";
import type { ChainType } from "@/redux/features/walletSlice";
import { shortenAddress } from "@/utils/shorten-address";

interface WalletAddressRowProps {
  address: string;
  /** Set when the wallet has several accounts, to show which one this is. */
  chainType: ChainType | null;
}

const WalletAddressRow = ({ address, chainType }: WalletAddressRowProps) => {
  const t = useTranslations("wallet");
  const [isCopied, setIsCopied] = useState(false);

  const copyAddress = async () => {
    await navigator.clipboard.writeText(address);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 3000);
  };

  return (
    <div className="flex items-center justify-between rounded-xl border border-[#DED5F6] bg-[#F7F5FD] px-3 py-2 dark:border-[#333755] dark:bg-[#17192A]">
      <div className="flex items-center gap-2">
        {chainType && (
          <Image
            src={CHAIN_TYPES[chainType].icon}
            width={18}
            height={18}
            alt={CHAIN_TYPES[chainType].label}
            className="rounded-full"
          />
        )}
        <span className="font-inter text-sm text-[#333755] dark:text-[#ECF1F0]">
          {shortenAddress(address)}
        </span>
      </div>

      {/* Demo addresses belong to nobody, so there is nothing worth copying. */}
      {!isDemoMode &&
        (isCopied ? (
          <div className="rounded-lg bg-[#E7E0F8] p-1.5 dark:bg-[#2513544D]">
            <CheckIcon width={18} className="text-[#582DC9] dark:text-[#9578E2]" />
          </div>
        ) : (
          <button
            type="button"
            onClick={copyAddress}
            aria-label={t("copyAddress")}
            className="rounded-lg p-1 hover:bg-[#E7E0F8] dark:hover:bg-[#2513544D]"
          >
            <CopyIcon className="text-[#858799] transition-colors hover:text-[#5C2FD3] dark:text-[#5C5F77] dark:hover:text-[#9578E2]" />
          </button>
        ))}
    </div>
  );
};

export default WalletAddressRow;
