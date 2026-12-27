import BigNumber from "bignumber.js";
import { useMemo } from "react";

import type { WalletToken } from "@/redux/features/walletSlice";
import { useAppSelector } from "@/redux/hooks";
import { coingeckoPlatformForChainId, SOLANA_CHAIN_ID } from "@/shared";

const ETHEREUM_CHAIN_ID = 1;

function nativeDecimalsForChain(chainId: number): number {
  if (chainId === SOLANA_CHAIN_ID) return 9;

  return 18;
}

/**
 * The smallest SOL balance an account may keep (890,880 lamports). It has to stay in the account on
 * top of the network cost. EVM chains have no such minimum.
 */
const SOLANA_FEE_PAYER_RENT_RESERVE_SOL = new BigNumber("0.00089088");

function gasCostToHumanNative(gasCostRaw: string, chainId: number): BigNumber {
  const decimals = nativeDecimalsForChain(chainId);

  return new BigNumber(gasCostRaw).dividedBy(new BigNumber(10).pow(decimals));
}

/** True when the wallet can pay the network fee, counting the sold amount if that is the same token. */
function coversNetworkFee(
  walletAssets: WalletToken[],
  chainId: number,
  feeInNativeUnits: string,
  soldNativeAmount: string
): boolean {
  const platform = coingeckoPlatformForChainId(chainId);
  const nativeAsset = walletAssets.find(
    (asset) => asset.chainLocalId === platform && asset.nativeToken
  );

  if (!nativeAsset) return true;

  const fee = gasCostToHumanNative(feeInNativeUnits, chainId);
  const required = chainId === SOLANA_CHAIN_ID ? fee.plus(SOLANA_FEE_PAYER_RENT_RESERVE_SOL) : fee;

  return new BigNumber(nativeAsset.balanceFormatted).minus(soldNativeAmount).gte(required);
}

interface UseBalanceValidationProps {
  swapFromSelection: {
    amount: string;
    chainId?: number | null;
    contractAddress: string | null;
  };
  quoteDetails: {
    gasCostInNativeToken?: string;
  };
}

interface BalanceValidation {
  balanceExceeded: boolean;
  insufficientGas: boolean;
}

/** Whether the connected wallet holds enough to sell the entered amount and pay the network fee. */
export const useBalanceValidation = ({
  swapFromSelection,
  quoteDetails,
}: UseBalanceValidationProps): BalanceValidation => {
  const walletAssets = useAppSelector((state) => state.wallet.walletAssets);
  const { amount, contractAddress } = swapFromSelection;
  const chainId = swapFromSelection.chainId ?? ETHEREUM_CHAIN_ID;
  const feeInNativeUnits = quoteDetails.gasCostInNativeToken || "0";

  return useMemo(() => {
    if (!amount || amount === "0") return { balanceExceeded: false, insufficientGas: false };

    const isNative = contractAddress === "native";
    const platform = coingeckoPlatformForChainId(chainId);
    const soldAsset = walletAssets?.find(
      (asset) =>
        asset.chainLocalId === platform &&
        asset.tokenAddress === (isNative ? null : contractAddress)
    );

    if (!walletAssets || !soldAsset) return { balanceExceeded: true, insufficientGas: false };

    try {
      return {
        balanceExceeded: new BigNumber(soldAsset.balanceFormatted).lt(amount),
        insufficientGas: !coversNetworkFee(
          walletAssets,
          chainId,
          feeInNativeUnits,
          isNative ? amount : "0"
        ),
      };
    } catch (error) {
      console.error("Error in balance validation:", error);

      return { balanceExceeded: true, insufficientGas: true };
    }
  }, [walletAssets, amount, contractAddress, chainId, feeInNativeUnits]);
};
