import Image from "next/image";

import { CHAIN_TYPES } from "@/components/header/connected-wallet/chain-types";
import CheckIcon from "@/components/icons/CheckIcon";
import type { ChainType, WalletAccount } from "@/redux/features/walletSlice";
import { shortenAddress } from "@/utils/shorten-address";

interface WalletAccountListProps {
  accounts: WalletAccount[];
  activeChainType: ChainType;
  onSelect: (chainType: ChainType) => void;
}

const WalletAccountList = ({ accounts, activeChainType, onSelect }: WalletAccountListProps) => (
  <div className="flex flex-col gap-2">
    {accounts.map(({ chainType, address }) => {
      const { icon, label } = CHAIN_TYPES[chainType];
      const isActive = chainType === activeChainType;

      return (
        <button
          key={chainType}
          type="button"
          onClick={() => onSelect(chainType)}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 w-full text-left ${
            isActive
              ? "bg-[#F0ECF9] border border-[#DED5F6] dark:bg-[#1C1F33] dark:border-[#363A58]"
              : "bg-transparent border border-transparent hover:bg-[#F5F2FA] dark:hover:bg-[#181A2A]"
          }`}
        >
          <div className="relative">
            <Image src={icon} width={24} height={24} alt={label} className="rounded-full" />
            {isActive && (
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#4CAF50] rounded-full border-[1.5px] dark:border-[#1F2133] border-[#F0ECF9]" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="font-inter font-medium text-sm dark:text-[#C4C6D0] text-[#4A4D6A]">
              {label}
            </div>
            <div className="font-inter text-xs dark:text-[#5C5F77] text-[#9496A8] truncate">
              {shortenAddress(address)}
            </div>
          </div>

          {isActive && (
            <CheckIcon width={14} className="shrink-0 text-[#858799] dark:text-[#5C5F77]" />
          )}
        </button>
      );
    })}
  </div>
);

export default WalletAccountList;
