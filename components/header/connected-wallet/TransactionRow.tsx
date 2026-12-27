import { motion } from "framer-motion";
import Image from "next/image";
import { useTranslations } from "next-intl";

import TransactionTokenIcon from "@/components/header/connected-wallet/TransactionTokenIcon";
import type { Chain } from "@/shared";
import type { TokenTransfer, WalletTransaction } from "@/types/wallet-history";
import { explorerTxUrl } from "@/utils/explorer-url";

const SWAP_ICON_SIZE = 32;
const TRANSFER_ICON_SIZE = 36;
const SWAP_ICON_CLASS = "border border-white bg-[#F0ECF9] dark:border-[#23263B] dark:bg-[#24273B]";

const formatDate = (timestamp: string): string =>
  new Date(timestamp).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Shortens long decimals without rounding small amounts such as 0.021 to nothing. */
const formatAmount = (value: string): string => {
  const amount = parseFloat(value);

  return Number.isFinite(amount)
    ? amount.toLocaleString("en-US", { maximumFractionDigits: 6 })
    : value;
};

/** The ticker, or a shortened contract address for a token without one. */
const tokenLabel = ({ token_symbol: symbol, address }: TokenTransfer): string => {
  if (symbol) return symbol.toUpperCase();

  return address ? `${address.slice(0, 4)}…${address.slice(-4)}` : "";
};

const findTransfer = (transaction: WalletTransaction) => {
  const { erc20Transfers = [], nativeTransfers = [], category } = transaction;
  const tokenTransfer =
    erc20Transfers.find(({ value_formatted: value }) => parseFloat(value) > 0) ?? erc20Transfers[0];

  if (tokenTransfer) {
    return {
      transfer: tokenTransfer,
      isNative: false,
      isReceived: category === "token receive",
    };
  }

  const [nativeTransfer] = nativeTransfers;

  return {
    transfer: nativeTransfer,
    isNative: true,
    isReceived: nativeTransfer?.direction === "receive",
  };
};

interface TransactionRowProps {
  transaction: WalletTransaction;
  chain: Chain | undefined;
  index: number;
  isLast: boolean;
}

const TransactionRow = ({ transaction, chain, index, isLast }: TransactionRowProps) => {
  const t = useTranslations();
  const explorerUrl = chain ? explorerTxUrl(chain.chainId, transaction.hash) : null;
  const { transfer, isNative, isReceived } = findTransfer(transaction);
  const { swap } = transaction;

  /** Native tokens come without a logo. The logo of their chain is the same picture. */
  const logoOf = (
    { token_logo: logo, address }: TokenTransfer,
    isNativeToken = !address
  ): string | null => {
    if (!chain) return null;

    return logo || (isNativeToken ? chain.logoUrl : null);
  };

  return (
    <motion.div
      className={`flex group justify-between items-center py-3 mb-1 ${
        isLast ? "" : "border-b-0 lg:border-b border-[#DED5F6] dark:border-[#292C44]"
      } ${
        explorerUrl
          ? "cursor-pointer hover:bg-[#E7E0F8]/30 dark:hover:bg-[#292C44]/20 transition-colors duration-200 rounded-lg rounded-b-none px-2"
          : ""
      }`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, delay: Math.min(index * 0.02, 0.2) }}
      onClick={
        explorerUrl ? () => window.open(explorerUrl, "_blank", "noopener,noreferrer") : undefined
      }
      title={explorerUrl ? t("wallet.viewInExplorer") : undefined}
    >
      <div className="flex gap-3 justify-between w-full items-start">
        <div className="flex gap-2.5 min-w-0">
          {swap ? (
            <div className="flex items-center shrink-0">
              <TransactionTokenIcon
                logoUrl={logoOf(swap.sent)}
                symbol={tokenLabel(swap.sent)}
                size={SWAP_ICON_SIZE}
                className={SWAP_ICON_CLASS}
              />
              <TransactionTokenIcon
                logoUrl={logoOf(swap.received)}
                symbol={tokenLabel(swap.received)}
                size={SWAP_ICON_SIZE}
                className={`z-10 -ml-2.5 ${SWAP_ICON_CLASS}`}
              />
            </div>
          ) : (
            <TransactionTokenIcon
              logoUrl={transfer ? logoOf(transfer, isNative) : null}
              symbol={transfer ? tokenLabel(transfer) : ""}
              size={TRANSFER_ICON_SIZE}
            />
          )}

          <div className="min-w-0 text-sm font-medium leading-tight">
            <div className="flex flex-col text-[#333755] dark:text-[#ECF1F0]">
              <span className="pb-0.5">
                {swap ? t("Swapped") : t(isReceived ? "Received" : "Sent")}
              </span>
              {swap ? (
                <span className="break-words">
                  {formatAmount(swap.sent.value_formatted)} {tokenLabel(swap.sent)}
                  <span className="mx-1 text-[#A58DE7] dark:text-[#5C5F77]">→</span>
                  {formatAmount(swap.received.value_formatted)} {tokenLabel(swap.received)}
                </span>
              ) : (
                transfer && (
                  <span>
                    {transfer.value_formatted} {tokenLabel(transfer)}
                  </span>
                )
              )}
            </div>
            <div className="mt-[2px] text-xs text-[#A58DE7] dark:text-[#5C5F77]">
              <div>{formatDate(transaction.blockTimestamp)}</div>
              <div>
                {t("Fee")} {parseFloat(transaction.transactionFee).toFixed(6)}
              </div>
            </div>
          </div>
        </div>

        {chain && (
          <div className="inline-flex w-max items-center gap-1 px-2 py-1 bg-[#E7E0F8] dark:bg-gray-500/20 text-[#5C2FD3] dark:text-gray-400 rounded-md text-xs border border-[#DED5F6] dark:border-gray-500/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <span>{chain.name}</span>
            <Image src={chain.logoUrl} alt="" width={12} height={12} className="rounded-full" />
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default TransactionRow;
