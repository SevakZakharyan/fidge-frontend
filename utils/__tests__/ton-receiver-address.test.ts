import { describe, expect, it } from "vitest";

import {
  SOLANA_CHAIN_ID,
  TON_CHAIN_ID,
  isUnsupportedTonCrossChain,
} from "@/shared/constants/chains";
import {
  isValidTonReceiverAddress,
  isLikelyTonAddress,
  isValidReceiverForDestinationChain,
  validateRecipientForChain,
} from "../cross-chain-receiver-address";

const ETHEREUM_CHAIN_ID = 1;

/** Real TON addresses. */
const TON_BOUNCEABLE_MASTER = "EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs"; // USDT jetton master (EQ)
const TON_NON_BOUNCEABLE_WALLET = "UQAeCZGBnVxwIK1Sn1wm-CTALzeUiNyNSbMZQYeMvy86q1KR"; // wallet (UQ)
const TON_RAW = "0:B113A994B5024A16719F69139328EB759596C38A25F59028B146FECDC3621DFE";

const EVM_ADDRESS = "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bE";
const SOLANA_ADDRESS = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

describe("isValidTonReceiverAddress", () => {
  it("accepts user-friendly bounceable (EQ) and non-bounceable (UQ) addresses", () => {
    expect(isValidTonReceiverAddress(TON_BOUNCEABLE_MASTER)).toBe(true);
    expect(isValidTonReceiverAddress(TON_NON_BOUNCEABLE_WALLET)).toBe(true);
  });

  it("accepts raw workchain:hex addresses", () => {
    expect(isValidTonReceiverAddress(TON_RAW)).toBe(true);
    expect(isValidTonReceiverAddress("-1:" + "a".repeat(64))).toBe(true);
  });

  it("rejects EVM, Solana, and malformed input", () => {
    expect(isValidTonReceiverAddress(EVM_ADDRESS)).toBe(false);
    expect(isValidTonReceiverAddress(SOLANA_ADDRESS)).toBe(false);
    expect(isValidTonReceiverAddress("")).toBe(false);
    expect(isValidTonReceiverAddress("EQshort")).toBe(false);
    expect(isValidTonReceiverAddress("0:nothex")).toBe(false);
  });
});

describe("isLikelyTonAddress", () => {
  it("trims and matches valid TON addresses", () => {
    expect(isLikelyTonAddress(`  ${TON_NON_BOUNCEABLE_WALLET}  `)).toBe(true);
    expect(isLikelyTonAddress(EVM_ADDRESS)).toBe(false);
  });
});

describe("isValidReceiverForDestinationChain (TON)", () => {
  it("validates TON addresses only for the TON chain", () => {
    expect(isValidReceiverForDestinationChain(TON_BOUNCEABLE_MASTER, TON_CHAIN_ID)).toBe(true);
    expect(isValidReceiverForDestinationChain(EVM_ADDRESS, TON_CHAIN_ID)).toBe(false);
    // A TON address is not valid on an EVM chain.
    expect(isValidReceiverForDestinationChain(TON_BOUNCEABLE_MASTER, ETHEREUM_CHAIN_ID)).toBe(
      false
    );
  });
});

describe("validateRecipientForChain (TON)", () => {
  it("accepts a valid TON recipient on TON", () => {
    expect(validateRecipientForChain(TON_NON_BOUNCEABLE_WALLET, TON_CHAIN_ID)).toEqual({
      ok: true,
    });
  });

  it("flags an EVM address on TON as wrong_chain_type", () => {
    expect(validateRecipientForChain(EVM_ADDRESS, TON_CHAIN_ID)).toEqual({
      ok: false,
      reason: "wrong_chain_type",
    });
  });

  it("flags a TON address on an EVM chain as wrong_chain_type", () => {
    expect(validateRecipientForChain(TON_BOUNCEABLE_MASTER, ETHEREUM_CHAIN_ID)).toEqual({
      ok: false,
      reason: "wrong_chain_type",
    });
  });

  it("reports empty and invalid input", () => {
    expect(validateRecipientForChain("", TON_CHAIN_ID)).toEqual({ ok: false, reason: "empty" });
    expect(validateRecipientForChain("not-an-address", TON_CHAIN_ID)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });
});

describe("isUnsupportedTonCrossChain", () => {
  it("blocks pairs where exactly one side is TON", () => {
    expect(isUnsupportedTonCrossChain(TON_CHAIN_ID, ETHEREUM_CHAIN_ID)).toBe(true);
    expect(isUnsupportedTonCrossChain(ETHEREUM_CHAIN_ID, TON_CHAIN_ID)).toBe(true);
    expect(isUnsupportedTonCrossChain(TON_CHAIN_ID, SOLANA_CHAIN_ID)).toBe(true);
  });

  it("allows same-chain TON and any non-TON pair", () => {
    expect(isUnsupportedTonCrossChain(TON_CHAIN_ID, TON_CHAIN_ID)).toBe(false);
    expect(isUnsupportedTonCrossChain(ETHEREUM_CHAIN_ID, SOLANA_CHAIN_ID)).toBe(false);
  });

  it("is a no-op for null/undefined chain ids", () => {
    expect(isUnsupportedTonCrossChain(null, TON_CHAIN_ID)).toBe(false);
    expect(isUnsupportedTonCrossChain(TON_CHAIN_ID, undefined)).toBe(false);
  });
});
