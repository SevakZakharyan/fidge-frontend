import {
  Keypair,
  SystemProgram,
  Transaction,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import bs58 from "bs58";
import { describe, expect, it } from "vitest";

import { parseSolanaSwapTransaction } from "@/services/wallets/solana-transactions";

const payer = Keypair.generate().publicKey;
const recipient = Keypair.generate().publicKey;
const recentBlockhash = Keypair.generate().publicKey.toBase58();
const transfer = SystemProgram.transfer({ fromPubkey: payer, toPubkey: recipient, lamports: 5 });

const versionedTransaction = new VersionedTransaction(
  new TransactionMessage({
    payerKey: payer,
    recentBlockhash,
    instructions: [transfer],
  }).compileToV0Message()
);
const serialized = Buffer.from(versionedTransaction.serialize());

describe("parseSolanaSwapTransaction", () => {
  it.each([
    ["swapTransaction", { swapTransaction: serialized.toString("base64") }],
    ["serializedTransaction", { serializedTransaction: serialized.toString("base64") }],
    ["transaction", { transaction: serialized.toString("base64") }],
    ["transactionRequest", { transactionRequest: { data: serialized.toString("base64") } }],
    [
      "action.transactionRequest",
      { action: { transactionRequest: { data: serialized.toString("base64") } } },
    ],
    ["unpadded base64url", { swapTransaction: ` ${serialized.toString("base64url")}\n` }],
  ])("reads a serialized transaction from %s", (_field, callData) => {
    const transaction = parseSolanaSwapTransaction(callData);

    expect(Buffer.from(transaction.serialize())).toEqual(serialized);
  });

  it("reads a legacy transaction", () => {
    const legacy = new Transaction({ feePayer: payer, recentBlockhash }).add(transfer);
    const bytes = legacy.serialize({ requireAllSignatures: false, verifySignatures: false });

    expect(parseSolanaSwapTransaction({ transaction: bytes.toString("base64") })).toBeDefined();
  });

  it("builds a transaction that is described as JSON", () => {
    const transaction = parseSolanaSwapTransaction({
      transaction: {
        feePayer: payer.toBase58(),
        recentBlockhash,
        instructions: [
          {
            programId: SystemProgram.programId.toBase58(),
            accounts: [
              { pubkey: payer.toBase58(), isSigner: true, isWritable: true },
              { pubkey: recipient.toBase58(), isSigner: false, isWritable: true },
            ],
            data: bs58.encode(transfer.data),
          },
        ],
      },
    });

    expect(Buffer.from(transaction.serialize())).toEqual(serialized);
  });

  it.each([null, {}, { transaction: "0xdeadbeef" }, { transaction: { instructions: [] } }])(
    "refuses a response without a Solana transaction: %j",
    (callData) => {
      expect(() => parseSolanaSwapTransaction(callData)).toThrow("contains no transaction");
    }
  );
});
