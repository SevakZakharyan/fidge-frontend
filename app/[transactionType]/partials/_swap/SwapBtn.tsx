import { useState } from "react";

import ReviewSwapDetails from "@/app/[transactionType]/partials/_swap/ReviewSwapDetails";
import SwapConfirmationStates from "@/app/[transactionType]/partials/SwapConfirmationStates";
import AppDesktopCenteredModal from "@/components/modals/AppDesktopCenteredModal";
import ReviewTradeModal from "@/components/modals/ReviewTradeModal";
import useSwapApproval from "@/hooks/useSwapApproval";
import { useAppSelector } from "@/redux/hooks";
import { useTranslations } from "next-intl";

const SwapBtn = () => {
  const isSwappable = useSwapApproval();
  const t = useTranslations();
  const [reviewModalOpened, setReviewModalOpened] = useState<boolean>(false);
  const confirmedSwap = useAppSelector((state) => state.confirmedSwap);

  const openReviewModal = () => {
    setReviewModalOpened(true);
  };

  return (
    <>
      <button
        className={`sw-btn ${isSwappable ? "" : "sw-disabled-btn"}`}
        onClick={openReviewModal}
      >
        {t("Swap")}
      </button>

      {reviewModalOpened && (
        <ReviewTradeModal title="Review" closeModalEvent={() => setReviewModalOpened(false)}>
          <ReviewSwapDetails closeParentModal={() => setReviewModalOpened(false)} />
        </ReviewTradeModal>
      )}

      {confirmedSwap.state && (
        <AppDesktopCenteredModal closeModalEvent={() => {}}>
          <SwapConfirmationStates state={confirmedSwap.state} message={confirmedSwap.message} />
        </AppDesktopCenteredModal>
      )}
    </>
  );
};

export default SwapBtn;
