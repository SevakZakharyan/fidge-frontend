import { WalletState } from "@/redux/features/walletSlice";
import BaseWalletService from "@/services/wallets/BaseWalletService";
import MetaMaskService from "@/services/wallets/MetaMaskService";
import WalletConnectService from "@/services/wallets/WalletConnectService";
import TonWalletService from "@/services/wallets/TonWalletService";

export function createWalletService(walletType: WalletState["provider"]): BaseWalletService {
  switch (walletType) {
    case "MetaMask":
      return MetaMaskService.getInstance();
    case "WalletConnect":
      return WalletConnectService.getInstance();
    case "TonConnect":
      return TonWalletService.getInstance();
    default:
      throw new Error("Wallet type not supported");
  }
}
