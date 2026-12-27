import { useDispatch } from "react-redux";

import { type StatusUpdate, SwapStatus } from "@/types/swap";
import { useCallback } from "react";
import {
  setError,
  setLoading,
  setRequested,
  setSuccess,
} from "@/redux/features/confirmedSwapSlice";

const useWalletStatus = () => {
  const dispatch = useDispatch();

  const handleStatusUpdate = useCallback(
    (update: StatusUpdate) => {
      switch (update.status) {
        case SwapStatus.PREPARING:
          dispatch(setLoading());
          break;
        case SwapStatus.REQUESTED:
          dispatch(setRequested(update.message));
          break;
        case SwapStatus.SUCCESS:
          dispatch(setSuccess());
          break;
        case SwapStatus.ERROR:
          dispatch(setError(update.message));
          break;
      }
    },
    [dispatch]
  );

  return {
    handleStatusUpdate,
  };
};

export default useWalletStatus;
