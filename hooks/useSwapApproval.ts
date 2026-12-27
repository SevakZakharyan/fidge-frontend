import { useState, useEffect } from "react";

import { useAppSelector } from "@/redux/hooks";
import { isEvmSolanaCrossChainSwap, SOLANA_CHAIN_ID } from "@/shared";
import { isValidReceiverForDestinationChain } from "@/utils/cross-chain-receiver-address";

const useSwapApproval = () => {
  const wallet = useAppSelector((state) => state.wallet);
  const swapFrom = useAppSelector((state) => state.tradeAssets.swapFrom);
  const swapTo = useAppSelector((state) => state.tradeAssets.swapTo);
  const swapToAmount = swapTo.amount;
  const maxImpactReached = useAppSelector((state) => state.swapQuoteDetails.maxImpactReached);
  const crossChainReceiverAddress = useAppSelector(
    (state) => state.tradeSwapSettings.crossChainReceiverAddress
  );

  const [swapAbleTrade, setSwapAbleTrade] = useState<boolean>(false);
  useEffect(() => {
    const destId = swapTo.chainId;
    const needsReceiver = destId != null && isEvmSolanaCrossChainSwap(swapFrom.chainId, destId);
    const receiverOk =
      !needsReceiver ||
      (crossChainReceiverAddress.trim() !== "" &&
        isValidReceiverForDestinationChain(crossChainReceiverAddress, destId));

    const needsSolanaSigner = swapFrom.chainId === SOLANA_CHAIN_ID;
    const hasSolanaSigner =
      !needsSolanaSigner ||
      wallet.accounts.some((a) => a.chainType === "solana") ||
      wallet.activeChainType === "solana";

    if (maxImpactReached) {
      setSwapAbleTrade(false);
    } else if (wallet?.walletAddress && swapToAmount.length > 0 && receiverOk && hasSolanaSigner) {
      setSwapAbleTrade(true);
    } else {
      setSwapAbleTrade(false);
    }
  }, [
    wallet,
    swapToAmount,
    maxImpactReached,
    swapFrom.chainId,
    swapTo.chainId,
    crossChainReceiverAddress,
  ]);

  return swapAbleTrade;
};

export default useSwapApproval;
