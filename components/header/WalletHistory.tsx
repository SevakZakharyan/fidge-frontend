import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import TransactionRow from "@/components/header/connected-wallet/TransactionRow";
import WalletListEmpty from "@/components/header/connected-wallet/WalletListEmpty";
import WalletListSkeleton from "@/components/header/connected-wallet/WalletListSkeleton";
import { useAppSelector } from "@/redux/hooks";
import { fetchWalletHistory } from "@/services/api/walletHistory";
import type { WalletTransaction } from "@/types/wallet-history";

const WalletHistory = () => {
  const t = useTranslations();
  const chains = useAppSelector((state) => state.chains.chains);
  const walletAddress = useAppSelector((state) => state.wallet.walletAddress);
  /** `null` while loading. */
  const [transactions, setTransactions] = useState<WalletTransaction[] | null>(null);

  useEffect(() => {
    let isCurrent = true;
    setTransactions(null);

    fetchWalletHistory(walletAddress)
      .catch((error) => {
        console.error(error);

        return [];
      })
      .then((loadedTransactions) => {
        // Another account may have been selected in the meantime.
        if (isCurrent) setTransactions(loadedTransactions);
      });

    return () => {
      isCurrent = false;
    };
  }, [walletAddress]);

  if (!transactions) return <WalletListSkeleton />;

  if (transactions.length === 0) {
    return (
      <WalletListEmpty
        title={t("NoHistory")}
        description={t("HistoryInfo")}
        icon={
          <>
            <path d="M12 7v5l3 2" />
            <circle cx="12" cy="12" r="9" />
          </>
        }
      />
    );
  }

  return (
    <div>
      {transactions.map((transaction, index) => (
        <TransactionRow
          key={transaction.hash}
          transaction={transaction}
          chain={chains[transaction.chainLocalId]}
          index={index}
          isLast={index === transactions.length - 1}
        />
      ))}
    </div>
  );
};

export default WalletHistory;
