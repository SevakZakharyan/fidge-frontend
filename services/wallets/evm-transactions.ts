import BigNumber from "bignumber.js";
import { type BrowserProvider, type Eip1193Provider, ethers } from "ethers";

import type { SendTokenParams } from "@/types/swap";
import type { EvmTransactionRequest } from "@/types/swap-calldata";
import { sleep } from "@/utils/sleep";

const ERC20_ABI = [
  "function allowance(address owner, address spender) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function transfer(address to, uint256 amount) returns (bool)",
];

const RECEIPT_POLL_INTERVAL_MS = 3000;

const toHexQuantity = (value: string | number): string => {
  const text = String(value);

  return text.startsWith("0x") ? text : `0x${new BigNumber(text).toString(16)}`;
};

/** `eth_sendTransaction` takes amounts as hex, while the backend sends them as decimals. */
export const toWalletTransaction = (transaction: EvmTransactionRequest): EvmTransactionRequest => {
  const { value, gas, gasPrice, ...rest } = transaction;
  const amounts = Object.entries({ value, gas, gasPrice })
    .filter(([, amount]) => amount !== undefined && amount !== null && amount !== "")
    .map(([name, amount]) => [name, toHexQuantity(amount as string | number)]);

  return { ...rest, ...Object.fromEntries(amounts) };
};

/** Whether the spender may move less of the token than the swap needs. */
export const isAllowanceTooLow = async (
  eip1193Provider: Eip1193Provider,
  tokenAddress: string,
  ownerAddress: string,
  spenderAddress: string,
  amount: string
): Promise<boolean> => {
  const provider = new ethers.BrowserProvider(eip1193Provider);
  await provider.send("eth_requestAccounts", []);

  const token = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
  const allowance: bigint = await token.allowance(ownerAddress, spenderAddress);
  const decimals = Number(await token.decimals());

  return allowance < ethers.parseUnits(amount, decimals);
};

/**
 * Waits until a transaction is mined and resolves to whether it succeeded.
 * @throws when it is not mined in time, because then its outcome is unknown.
 */
export const waitForTransaction = async (
  provider: BrowserProvider,
  transactionHash: string,
  timeoutMs = 120_000
): Promise<boolean> => {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    await sleep(RECEIPT_POLL_INTERVAL_MS);

    try {
      const receipt = await provider.getTransactionReceipt(transactionHash);

      if (receipt && (await receipt.confirmations()) > 0) return receipt.status === 1;
    } catch (error) {
      // One failed request says nothing about the transaction, so keep asking.
      console.error("Error checking transaction status:", error);
    }
  }

  throw new Error(
    `Transaction ${transactionHash} confirmation timed out after ${timeoutMs / 1000} seconds`
  );
};

/** Accepts an address or an ENS name such as `vitalik.eth`. */
export const resolveRecipient = async (
  provider: BrowserProvider,
  recipient: string
): Promise<string> => {
  if (recipient.startsWith("0x") && !recipient.includes(".")) return recipient;

  try {
    const address = await provider.resolveName(recipient);
    if (address) return address;
  } catch (error) {
    console.error("ENS resolution error:", error);
  }

  throw new Error(`Invalid recipient address or ENS name: ${recipient}`);
};

/** Sends a native or ERC-20 token and resolves to the hash once the transaction is mined. */
export const transferEvmToken = async (
  provider: BrowserProvider,
  recipientAddress: string,
  { tokenAddress, amount, decimals, onSubmitted }: SendTokenParams
): Promise<string> => {
  const signer = await provider.getSigner();
  let transaction: ethers.TransactionResponse;

  if (tokenAddress === null || tokenAddress === "native") {
    transaction = await signer.sendTransaction({
      to: recipientAddress,
      value: ethers.parseEther(amount),
    });
  } else {
    const token = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
    const tokenDecimals = decimals ?? Number(await token.decimals());

    transaction = await token.transfer(recipientAddress, ethers.parseUnits(amount, tokenDecimals));
  }

  onSubmitted?.();

  const receipt = await transaction.wait();

  return receipt?.hash || transaction.hash;
};
