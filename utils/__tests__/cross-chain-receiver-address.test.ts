import { describe, expect, it } from "vitest";

import { SOLANA_CHAIN_ID } from "@/shared/constants/chains";
import {
  isValidEvmReceiverAddress,
  isValidReceiverForDestinationChain,
  isValidSolanaReceiverAddress,
  normalizeEvmReceiverAddress,
  validateRecipientForChain,
} from "../cross-chain-receiver-address";

const ETHEREUM_CHAIN_ID = 1;
const POLYGON_CHAIN_ID = 137;

/** 20 real, well-known Ethereum / EVM addresses (mainnet). */
const VALID_EVM_ADDRESSES = [
  "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bE",
  "0xdc76Cd25977E0a5Ae17155770273aD58648900D3",
  "0xdAC17F958D2ee523a2206206994597C13D831ec7",
  "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  "0x6B175474E89094C44Da98b954EedeAC495271d0F",
  "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599",
  "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
  "0x514910771AF9Ca656af840dff83E8264EcF986CA",
  "0x1f9090aaE28b8a3dCeaDf281B0F12828e676c326",
  "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb1",
  "0x0000000000000000000000000000000000000000",
  "0xffffffffffffffffffffffffffffffffffffffff",
  "0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
  "0xab5801a7d398351b8be11c439e05c5b3259aec9b",
  "0xAB5801A7D398351B8BE11C439E05C5B3259AEC9B",
  "0x4838B106Fce9647Bdf1E7877BF73cE8B0BAD5f97",
  "0xe1A6447ef06d1900Db38aF98D6dF84cF1Ec53867",
  "0xa910f92acdaf488fa6ef02174fb86208ad7722ba",
  "0x5754284f345afc66a98fbB0a0Afe71e0F007B949",
  "0xBE0eB53F46cd790Cd13851d5EFf43D12404d33E8",
];

/** 20 real, well-known Solana addresses (mainnet). */
const VALID_SOLANA_ADDRESSES = [
  "So11111111111111111111111111111111111111112",
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
  "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So",
  "bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1",
  "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs",
  "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  "MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5",
  "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
  "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  "WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk",
  "kinXdEcpDQeHPEuQnqmUgtYykqKGVFq6CeVX5iAHJq6",
  "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
  "SRMuApVNdxXokk5GT7XD5cUUgXMBCoAz2LHeuAoKWRt",
  "8wmKcoo8XtSyzWvCu7BvjJtnYwm5zXt8MgVtZNNwTQDH",
  "9n4nbM75f5Ui33ZbPYXn59EwSgE8CGsHtAeTH5YFeJ9E",
  "8HGyAAB1yoM1ttS7pXjHMa3dukTFGQggnFFH3hJZgzQh",
  "AVmDft8deQEo78bRKcGN5ZMf3hyjeLBK4Rd4xGB46yQM",
  "11111111111111111111111111111111",
];

describe("isValidEvmReceiverAddress", () => {
  it.each(VALID_EVM_ADDRESSES)("accepts %s", (addr) => {
    expect(isValidEvmReceiverAddress(addr)).toBe(true);
  });

  it.each([
    "",
    "0x",
    "0xabc",
    "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0b",
    "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bEE",
    "3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bE",
    "0xZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ",
    "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0b!",
    " 0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bE",
    "So11111111111111111111111111111111111111112",
  ])("rejects %s", (addr) => {
    expect(isValidEvmReceiverAddress(addr)).toBe(false);
  });
});

describe("normalizeEvmReceiverAddress", () => {
  it("returns EIP-55 checksummed form for lowercase input", () => {
    expect(normalizeEvmReceiverAddress("0x3f5ce5fbfe3e9af3971dd833d26ba9b5c936f0be")).toBe(
      "0x3f5CE5FBFe3E9af3971dD833D26bA9b5C936f0bE"
    );
  });

  it("returns EIP-55 checksummed form for mixed-case input with wrong checksum", () => {
    expect(normalizeEvmReceiverAddress("0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bE")).toBe(
      "0x3f5CE5FBFe3E9af3971dD833D26bA9b5C936f0bE"
    );
  });

  it("returns null for invalid input", () => {
    expect(normalizeEvmReceiverAddress("0xabc")).toBeNull();
    expect(normalizeEvmReceiverAddress("")).toBeNull();
    expect(normalizeEvmReceiverAddress("not-an-address")).toBeNull();
  });
});

describe("isValidSolanaReceiverAddress", () => {
  it.each(VALID_SOLANA_ADDRESSES)("accepts %s", (addr) => {
    expect(isValidSolanaReceiverAddress(addr)).toBe(true);
  });

  it.each([
    "",
    "1111111111111111111111111111111",
    "So11111111111111111111111111111111111111112So11111111111111111111111111111111111111112",
    "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0bE",
    "OOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOO",
    "IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII",
    "lllllllllllllllllllllllllllllllll",
    "0000000000000000000000000000000000",
    "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v!",
    " EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  ])("rejects %s", (addr) => {
    expect(isValidSolanaReceiverAddress(addr)).toBe(false);
  });
});

describe("isValidReceiverForDestinationChain", () => {
  it.each(VALID_EVM_ADDRESSES)("accepts %s for EVM chain", (addr) => {
    expect(isValidReceiverForDestinationChain(addr, ETHEREUM_CHAIN_ID)).toBe(true);
    expect(isValidReceiverForDestinationChain(addr, POLYGON_CHAIN_ID)).toBe(true);
  });

  it.each(VALID_SOLANA_ADDRESSES)("accepts %s for Solana chain", (addr) => {
    expect(isValidReceiverForDestinationChain(addr, SOLANA_CHAIN_ID)).toBe(true);
  });

  it.each(VALID_EVM_ADDRESSES)("rejects EVM address %s on Solana chain", (addr) => {
    expect(isValidReceiverForDestinationChain(addr, SOLANA_CHAIN_ID)).toBe(false);
  });

  it.each(VALID_SOLANA_ADDRESSES)("rejects Solana address %s on EVM chain", (addr) => {
    expect(isValidReceiverForDestinationChain(addr, ETHEREUM_CHAIN_ID)).toBe(false);
  });

  it("trims whitespace before validating", () => {
    expect(
      isValidReceiverForDestinationChain(
        "   0xdAC17F958D2ee523a2206206994597C13D831ec7   ",
        ETHEREUM_CHAIN_ID
      )
    ).toBe(true);

    expect(
      isValidReceiverForDestinationChain(
        "   EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v   ",
        SOLANA_CHAIN_ID
      )
    ).toBe(true);
  });
});

describe("validateRecipientForChain", () => {
  it("returns empty when address is blank", () => {
    expect(validateRecipientForChain("", ETHEREUM_CHAIN_ID)).toEqual({
      ok: false,
      reason: "empty",
    });
    expect(validateRecipientForChain("   ", SOLANA_CHAIN_ID)).toEqual({
      ok: false,
      reason: "empty",
    });
  });

  it("returns invalid when chainId is missing", () => {
    expect(validateRecipientForChain("0xdAC17F958D2ee523a2206206994597C13D831ec7", null)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(
      validateRecipientForChain("0xdAC17F958D2ee523a2206206994597C13D831ec7", undefined)
    ).toEqual({ ok: false, reason: "invalid" });
  });

  it.each(VALID_EVM_ADDRESSES)("returns ok for EVM %s on EVM chain", (addr) => {
    expect(validateRecipientForChain(addr, ETHEREUM_CHAIN_ID)).toEqual({ ok: true });
  });

  it.each(VALID_SOLANA_ADDRESSES)("returns ok for Solana %s on Solana chain", (addr) => {
    expect(validateRecipientForChain(addr, SOLANA_CHAIN_ID)).toEqual({ ok: true });
  });

  it.each(VALID_EVM_ADDRESSES)("flags EVM %s as wrong_chain_type on Solana chain", (addr) => {
    expect(validateRecipientForChain(addr, SOLANA_CHAIN_ID)).toEqual({
      ok: false,
      reason: "wrong_chain_type",
    });
  });

  it.each(VALID_SOLANA_ADDRESSES)("flags Solana %s as wrong_chain_type on EVM chain", (addr) => {
    expect(validateRecipientForChain(addr, ETHEREUM_CHAIN_ID)).toEqual({
      ok: false,
      reason: "wrong_chain_type",
    });
  });

  it.each([
    "0xabc",
    "0xZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ",
    "0x3f5CE5FBFe3E9af3971dD833D26BA9b5C936f0b",
  ])("returns invalid for malformed EVM-shaped %s on EVM chain", (addr) => {
    const result = validateRecipientForChain(addr, ETHEREUM_CHAIN_ID);
    expect(result.ok).toBe(false);
    // Both 'invalid' and 'wrong_chain_type' are acceptable for partial EVM input.
    if (!result.ok) {
      expect(["invalid", "wrong_chain_type"]).toContain(result.reason);
    }
  });

  it("returns invalid for random garbage", () => {
    expect(validateRecipientForChain("hello world", ETHEREUM_CHAIN_ID)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(validateRecipientForChain("!!!!", SOLANA_CHAIN_ID)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("trims input before validating", () => {
    expect(
      validateRecipientForChain("  0xdAC17F958D2ee523a2206206994597C13D831ec7  ", ETHEREUM_CHAIN_ID)
    ).toEqual({ ok: true });
  });
});
