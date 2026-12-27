import { TransactionTypes } from "@/enums/TransactionTypes";
import "@/styles/pages/trade.css";
import type { Metadata } from "next";
import Link from "next/link";
import SwapTab from "@/app/[transactionType]/partials/_swap/SwapTab";
import SendTab from "@/app/[transactionType]/partials/SendTab";
import TransactionDetails from "@/components/tabs/TransactionDetails";
import TradeSettings from "@/app/[transactionType]/partials/TradeSettings";
import { getTranslations } from "next-intl/server";
import TranslatedText from "@/components/TranslatedText";
import CrossChainBadge from "@/components/CrossChainBadge";

export async function generateStaticParams() {
  return [{ transactionType: TransactionTypes.SWAP }, { transactionType: TransactionTypes.SEND }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ transactionType: string }>;
}): Promise<Metadata> {
  const transactionType = (await params).transactionType;
  const t = await getTranslations("SEO.trade");

  if (transactionType === TransactionTypes.SEND) {
    return {
      title: t("sendTitle"),
      description: t("sendDescription"),
      alternates: {
        canonical: "https://www.fidge.net/send",
      },
      // Without this, og:url is inherited from the root layout and points
      // at the homepage instead of this page. Keep it in sync with canonical.
      openGraph: {
        title: t("sendTitle"),
        description: t("sendDescription"),
        url: "https://www.fidge.net/send",
      },
    };
  }

  return {
    title: t("swapTitle"),
    description: t("swapDescription"),
    alternates: {
      canonical: "https://www.fidge.net/swap",
    },
    // Without this, og:url is inherited from the root layout and points
    // at the homepage instead of this page. Keep it in sync with canonical.
    openGraph: {
      title: t("swapTitle"),
      description: t("swapDescription"),
      url: "https://www.fidge.net/swap",
    },
  };
}

const transactionType = async ({ params }: { params: Promise<{ transactionType: string }> }) => {
  const transactionType = (await params).transactionType;

  const renderContentByType = () => {
    switch (transactionType) {
      case TransactionTypes.SWAP:
        return <SwapTab />;
      case TransactionTypes.SEND:
        return <SendTab />;
      default:
        return <SwapTab />;
    }
  };

  return (
    <div className="flex justify-center pt-[60px] pb-[100px] lg:px-0 px-3">
      <div className="w-auto max-w-[458px] lg:w-[458px] flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center" data-tour="swap-tabs">
            <Link
              href="/swap"
              className={`${transactionType === TransactionTypes.SWAP ? "active-type" : ""} transaction-type`}
            >
              <TranslatedText messageKey="Swap" />
            </Link>

            <Link
              href="/send"
              className={`${transactionType === TransactionTypes.SEND ? "active-type" : ""} transaction-type`}
            >
              <TranslatedText messageKey="Send" />
            </Link>

            {transactionType === TransactionTypes.SWAP && <CrossChainBadge />}
          </div>

          <div
            className={transactionType !== TransactionTypes.SWAP ? "invisible" : ""}
            data-tour="swap-settings"
          >
            <TradeSettings />
          </div>
        </div>

        <div className="w-auto max-w-[458px] lg:w-[458px]">{renderContentByType()}</div>

        {transactionType === TransactionTypes.SWAP && (
          <div>
            <TransactionDetails />
          </div>
        )}
      </div>
    </div>
  );
};

export default transactionType;
