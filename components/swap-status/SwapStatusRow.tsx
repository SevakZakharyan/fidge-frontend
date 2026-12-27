import { useTranslations } from "next-intl";
import Image from "next/image";

import SwapStatusMark from "@/components/swap-status/SwapStatusMark";
import { dismissSwap } from "@/redux/features/swapTrackerSlice";
import { useAppDispatch } from "@/redux/hooks";
import type { TrackedSwap } from "@/types/swapTracker";
import { explorerTxUrl } from "@/utils/explorer-url";
import { formatElapsed, swapStatusVisual } from "@/utils/swap-tracker-view";

const FALLBACK_LOGO = "/logo-white.svg";

const findExplorerLink = (
  swap: TrackedSwap
): { url: string; labelKey: "viewTx" | "viewSettlement" } | null => {
  if (swap.kind === "cross-chain") {
    // Explorers do not know the order hash, only the transaction that settles it.
    const url = explorerTxUrl(swap.toChainId, swap.fillTxHash);

    return url ? { url, labelKey: "viewSettlement" } : null;
  }

  const url = explorerTxUrl(swap.fromChainId, swap.externalId);

  return url ? { url, labelKey: "viewTx" } : null;
};

const SwapStatusRow = ({ swap, now }: { swap: TrackedSwap; now: number }) => {
  const t = useTranslations("SwapStatusIndicator");
  const dispatch = useAppDispatch();
  const visual = swapStatusVisual(swap.status);
  const explorer = findExplorerLink(swap);

  return (
    <div className="ssi-row">
      <span className="ssi-row__status" aria-hidden>
        <SwapStatusMark visual={visual} loaderSize={20} />
      </span>

      <div className="ssi-row__body">
        <div className="ssi-row__pair">
          <Image
            src={swap.fromLogo || FALLBACK_LOGO}
            alt={swap.fromSymbol}
            width={20}
            height={20}
            className="ssi-row__logo"
          />
          <span className="ssi-row__amount">
            {swap.fromAmount} {swap.fromSymbol?.toUpperCase()}
          </span>
          <svg
            className="ssi-row__arrow"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
          <Image
            src={swap.toLogo || FALLBACK_LOGO}
            alt={swap.toSymbol}
            width={20}
            height={20}
            className="ssi-row__logo"
          />
          <span className="ssi-row__amount">
            {swap.toAmount} {swap.toSymbol?.toUpperCase()}
          </span>
        </div>

        <div className="ssi-row__meta">
          <span className={`ssi-row__statuslabel ssi-row__statuslabel--${visual}`}>
            {t(`status.${swap.status}`)}
          </span>
          <span>·</span>
          <span>{formatElapsed(swap.submittedAt, now)}</span>
          {swap.kind === "cross-chain" && (
            <>
              <span>·</span>
              <span>{t("crossChain")}</span>
            </>
          )}
          {explorer && (
            <>
              <span>·</span>
              <a
                className="ssi-row__link"
                href={explorer.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t(explorer.labelKey)}
              </a>
            </>
          )}
        </div>
      </div>

      {swap.status !== "pending" && (
        <button
          className="ssi-iconbtn ssi-row__dismiss"
          onClick={() => dispatch(dismissSwap({ swapIntentId: swap.swapIntentId }))}
          aria-label={t("dismiss")}
          title={t("dismiss")}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default SwapStatusRow;
