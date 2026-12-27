"use client";

import "@/styles/components/tabs/send-tab.css";
import BigNumber from "bignumber.js";
import { useTranslations } from "next-intl";
import { useState } from "react";

import SendAmountField from "@/app/[transactionType]/partials/_send/SendAmountField";
import SendRecipientField from "@/app/[transactionType]/partials/_send/SendRecipientField";
import SendTokenField from "@/app/[transactionType]/partials/_send/SendTokenField";
import ConnectWalletBtn from "@/app/[transactionType]/partials/ConnectWalletBtn";
import { useAppSelector } from "@/redux/hooks";
import { createWalletService } from "@/services/wallets/WalletServiceFactory";
import { SOLANA_CHAIN_ID } from "@/shared";
import type Asset from "@/types/asset";
import type { SendTokenParams } from "@/types/swap";
import { amountFromBalanceFraction } from "@/utils/amount-from-balance-fraction";
import {
  normalizeEvmReceiverAddress,
  type RecipientAddressValidation,
  validateRecipientForChain,
} from "@/utils/cross-chain-receiver-address";
import { isValidNumber } from "@/utils/number-format";
import { toastError } from "@/utils/toast";
import { findWalletTokenForAsset } from "@/utils/wallet-token-for-trade";

const SendTab = () => {
  const t = useTranslations();
  const { walletAddress, walletAssets, provider } = useAppSelector((state) => state.wallet);
  const chains = useAppSelector((state) => state.chains.chains);
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [asset, setAsset] = useState<Asset | null>(null);

  const chainId = asset ? chains[asset.platform]?.chainId : undefined;
  const walletToken = asset ? findWalletTokenForAsset(walletAssets, asset) : undefined;
  const balance = walletToken?.balanceFormatted ?? "0";
  const decimals = walletToken?.decimals ?? asset?.decimals;

  const hasAmount = isValidNumber(amount);
  const canCompareBalance = Boolean(walletAddress && asset);
  const exceedsBalance = canCompareBalance && hasAmount && new BigNumber(balance).lt(amount);

  // Which addresses are valid depends on the chain, so until a token is chosen any of them is.
  const recipientValidation: RecipientAddressValidation =
    recipient && chainId === undefined
      ? { ok: true }
      : validateRecipientForChain(recipient, chainId);

  const canSend = asset !== null && hasAmount && !exceedsBalance && recipientValidation.ok;

  const selectAmountPreset = (fraction: number | "max") => {
    const presetAmount = amountFromBalanceFraction(balance, fraction, decimals);

    if (presetAmount) setAmount(presetAmount);
  };

  const sendToken = async () => {
    if (!asset || chainId === undefined) {
      toastError(t("wentWrong"));

      return;
    }

    const isSolana = chainId === SOLANA_CHAIN_ID;
    const transfer: SendTokenParams = {
      tokenAddress: asset.contractAddress,
      recipientAddress: isSolana
        ? recipient
        : (normalizeEvmReceiverAddress(recipient) ?? recipient),
      amount,
      chainId,
      decimals,
      onSubmitted: () => {
        setAmount("");
        setRecipient("");
      },
    };

    try {
      const walletService = createWalletService(provider);
      walletService.setTranslations(t);

      await (isSolana
        ? walletService.sendSolanaToken(transfer, walletAddress)
        : walletService.sendToken(transfer));
    } catch (error) {
      // The wallet service has already told the user.
      console.error("Failed to send the token", error);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="send-tab">
        <SendAmountField
          amount={amount}
          onChange={setAmount}
          exceedsBalance={exceedsBalance}
          hasPresets={canCompareBalance && new BigNumber(balance).gt(0)}
          onSelectPreset={selectAmountPreset}
        />
        <SendTokenField asset={asset} balance={balance} onSelect={setAsset} />
      </div>

      <SendRecipientField
        address={recipient}
        onChange={setRecipient}
        validation={recipientValidation}
        chainId={chainId}
      />

      {walletAddress ? (
        <div className="send-btn">
          <button
            type="button"
            onClick={sendToken}
            disabled={!canSend}
            className={`${canSend ? "" : "pointer-events-none opacity-50"} dark:text-[#ded5f6] text-[#5C2FD3] text-lg font-semibold font-inter leading-none tracking-tight`}
          >
            {t("Send")}
          </button>
        </div>
      ) : (
        <ConnectWalletBtn />
      )}
    </div>
  );
};

export default SendTab;
