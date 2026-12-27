import { useCallback } from "react";

import type { WalletShortcut } from "@/config/appkit-wallets";
import { DEMO_ADDRESSES } from "@/demo/accounts";
import type useWalletConnection from "@/hooks/useWalletConnection";
import {
  addAccount,
  setWalletAddress,
  switchActiveChain,
  type ChainType,
  type WalletProviderName,
} from "@/redux/features/walletSlice";
import { useAppDispatch } from "@/redux/hooks";
import { sleep } from "@/utils/sleep";

const CONNECT_DELAY_MS = 600;

/** Demo replacement for `useWalletConnection`: same interface, but only placeholder accounts. */
const useDemoWalletConnection = (): ReturnType<typeof useWalletConnection> => {
  const dispatch = useAppDispatch();

  const connect = async (provider: WalletProviderName, chainTypes: ChainType[]): Promise<void> => {
    await sleep(CONNECT_DELAY_MS);
    chainTypes.forEach((chainType) => {
      dispatch(addAccount({ address: DEMO_ADDRESSES[chainType], chainType, provider }));
    });

    const [primaryChain] = chainTypes;
    dispatch(
      setWalletAddress({
        walletAddress: DEMO_ADDRESSES[primaryChain],
        provider,
        chainType: primaryChain,
      })
    );
  };

  const connectToWalletButton = ({ primaryChain, multichain }: WalletShortcut): Promise<void> => {
    const secondaryChain = primaryChain === "evm" ? "solana" : "evm";

    return connect("WalletConnect", multichain ? [primaryChain, secondaryChain] : [primaryChain]);
  };

  const switchChainType = useCallback(
    async (chainType: ChainType): Promise<boolean> => {
      dispatch(switchActiveChain(chainType));

      return true;
    },
    [dispatch]
  );

  return {
    connectToMetamask: () => connect("MetaMask", ["evm", "solana"]),
    connectToWalletConnect: () => connect("WalletConnect", ["evm", "solana"]),
    connectToCoinBase: () => connect("WalletConnect", ["evm"]),
    connectToWalletButton,
    connectToTon: () => connect("TonConnect", ["ton"]),
    switchChainType,
  };
};

export default useDemoWalletConnection;
