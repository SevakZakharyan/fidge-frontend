import {
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
  getAssociatedTokenAddress,
  getMint,
} from "@solana/spl-token";
import {
  type AccountMeta,
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import BigNumber from "bignumber.js";
import bs58 from "bs58";

import type { SendTokenParams } from "@/types/swap";

const SOLANA_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://solana-rpc.publicnode.com";

type JsonObject = Record<string, unknown>;

const asObject = (value: unknown): JsonObject | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as JsonObject) : null;

const firstString = (...values: unknown[]): string | null =>
  (values.find((value) => typeof value === "string" && value !== "") as string | undefined) ?? null;

export const createSolanaConnection = (): Connection => new Connection(SOLANA_RPC_URL, "confirmed");

const parseAccount = (value: unknown): AccountMeta | null => {
  const account = asObject(value);
  const publicKey = firstString(account?.pubkey, account?.pubKey);
  if (!account || !publicKey) return null;

  return {
    pubkey: new PublicKey(publicKey),
    isSigner: Boolean(account.isSigner ?? account.signer),
    isWritable: Boolean(account.isWritable ?? account.writable),
  };
};

const parseInstruction = (value: unknown): TransactionInstruction | null => {
  const instruction = asObject(value);
  const programId = firstString(instruction?.programId);
  if (!instruction || !programId) return null;

  if (typeof instruction.data !== "string") {
    throw new Error("Solana swap: an instruction has no data");
  }

  const accounts = Array.isArray(instruction.accounts) ? instruction.accounts : [];

  return new TransactionInstruction({
    programId: new PublicKey(programId),
    keys: accounts.map(parseAccount).filter((account) => account !== null),
    data: Buffer.from(instruction.data ? bs58.decode(instruction.data) : []),
  });
};

/** Some routes describe the transaction as JSON (`instructions`, `feePayer`, `recentBlockhash`). */
const buildFromInstructions = (callData: JsonObject): VersionedTransaction | null => {
  const transaction = asObject(callData.transaction);
  const feePayer = firstString(transaction?.feePayer, transaction?.fee_payer);
  const recentBlockhash = firstString(transaction?.recentBlockhash, transaction?.recentBlockHash);

  if (!Array.isArray(transaction?.instructions) || !feePayer || !recentBlockhash) return null;

  const instructions = transaction.instructions
    .map(parseInstruction)
    .filter((instruction) => instruction !== null);

  if (instructions.length === 0) return null;

  return new VersionedTransaction(
    new TransactionMessage({
      payerKey: new PublicKey(feePayer),
      recentBlockhash,
      instructions,
    }).compileToV0Message()
  );
};

/** Other routes send the serialized transaction, under one of several field names. */
const findSerializedTransaction = (callData: JsonObject): string | null => {
  const transactionRequest =
    asObject(callData.transactionRequest) ??
    asObject(asObject(callData.action)?.transactionRequest);
  const isNotHex = (value: unknown) => typeof value === "string" && !value.startsWith("0x");

  return firstString(
    callData.swapTransaction,
    callData.serializedTransaction,
    ...[callData.transaction, transactionRequest?.data].filter(isNotHex)
  );
};

const deserializeTransaction = (serialized: string): VersionedTransaction | Transaction => {
  // Node's decoder accepts base64 and base64url, with or without padding.
  const bytes = new Uint8Array(Buffer.from(serialized.trim(), "base64"));

  if (bytes.length === 0) {
    throw new Error("Solana transaction: empty buffer after base64 decode");
  }

  try {
    return VersionedTransaction.deserialize(bytes);
  } catch {
    return Transaction.from(bytes);
  }
};

/** Reads the transaction to sign from the backend's swap response. */
export const parseSolanaSwapTransaction = (
  callData: unknown
): VersionedTransaction | Transaction => {
  const response = asObject(callData) ?? {};
  const transaction = buildFromInstructions(response);
  if (transaction) return transaction;

  const serialized = findSerializedTransaction(response);

  if (!serialized) {
    throw new Error("Solana swap: the API response contains no transaction");
  }

  return deserializeTransaction(serialized);
};

/** Sends a signed swap and resolves to its signature once it is confirmed. */
export const broadcastSolanaSwap = async (signedTransaction: Uint8Array): Promise<string> => {
  const connection = createSolanaConnection();
  const signature = await connection.sendRawTransaction(signedTransaction, {
    skipPreflight: false,
    maxRetries: 3,
  });
  const latestBlockhash = await connection.getLatestBlockhash();

  await connection.confirmTransaction({ signature, ...latestBlockhash }, "confirmed");

  return signature;
};

/** Converts "1.5" to the token's smallest unit, dropping digits it cannot represent. */
const toSmallestUnit = (amount: string, unitsPerToken: BigNumber): string =>
  new BigNumber(amount).times(unitsPerToken).toFixed(0, BigNumber.ROUND_DOWN);

const buildTokenTransfer = async (
  connection: Connection,
  sender: PublicKey,
  recipient: PublicKey,
  { tokenAddress, amount, decimals }: SendTokenParams & { tokenAddress: string }
): Promise<TransactionInstruction[]> => {
  const mint = new PublicKey(tokenAddress);
  const senderAccount = await getAssociatedTokenAddress(mint, sender);
  const recipientAccount = await getAssociatedTokenAddress(mint, recipient);
  const recipientHasAccount = await getAccount(connection, recipientAccount).then(
    () => true,
    () => false
  );
  const tokenDecimals = decimals ?? (await getMint(connection, mint)).decimals;
  const units = BigInt(toSmallestUnit(amount, new BigNumber(10).pow(tokenDecimals)));
  const transfer = createTransferInstruction(senderAccount, recipientAccount, sender, units);

  if (recipientHasAccount) return [transfer];

  return [
    createAssociatedTokenAccountInstruction(sender, recipientAccount, recipient, mint),
    transfer,
  ];
};

/** Builds an unsigned transfer of SOL or an SPL token. */
export const buildSolanaTransfer = async (
  connection: Connection,
  senderAddress: string,
  params: SendTokenParams
): Promise<{ transaction: Transaction; lastValidBlockHeight: number; blockhash: string }> => {
  const sender = new PublicKey(senderAddress);
  const recipient = new PublicKey(params.recipientAddress);
  const { tokenAddress, amount } = params;
  const transaction = new Transaction();

  if (tokenAddress === null || tokenAddress === "native") {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: sender,
        toPubkey: recipient,
        lamports: Number(toSmallestUnit(amount, new BigNumber(LAMPORTS_PER_SOL))),
      })
    );
  } else {
    const instructions = await buildTokenTransfer(connection, sender, recipient, {
      ...params,
      tokenAddress,
    });
    transaction.add(...instructions);
  }

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.feePayer = sender;

  return { transaction, blockhash, lastValidBlockHeight };
};
