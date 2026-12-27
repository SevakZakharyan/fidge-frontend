"use client";

import "@/styles/components/demo-mode.css";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useSyncExternalStore } from "react";
import ReactDom from "react-dom";

import { getPendingApproval, subscribeToApprovals } from "@/demo/wallet/approval-request";

const DemoWalletDialog = () => {
  const t = useTranslations("Demo.wallet");
  const approval = useSyncExternalStore(subscribeToApprovals, getPendingApproval, () => null);
  const approveButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    approveButtonRef.current?.focus();
  }, [approval]);

  if (!approval) {
    return null;
  }

  const { request, respond } = approval;

  return ReactDom.createPortal(
    <div
      className="demo-wallet-overlay"
      onKeyDown={(event) => event.key === "Escape" && respond(false)}
    >
      <div
        className="demo-wallet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-wallet-title"
      >
        <p className="demo-wallet__label">{t("label")}</p>
        <p className="demo-wallet__title" id="demo-wallet-title">
          {t(request.action, request.values)}
        </p>
        <p className="demo-wallet__network">{t("network", { network: request.network })}</p>
        <p className="demo-wallet__note">{t("note")}</p>

        <div className="demo-wallet__actions">
          <button type="button" className="demo-btn" onClick={() => respond(false)}>
            {t("reject")}
          </button>
          <button
            type="button"
            className="demo-btn demo-btn--primary"
            ref={approveButtonRef}
            onClick={() => respond(true)}
          >
            {t("approve")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DemoWalletDialog;
