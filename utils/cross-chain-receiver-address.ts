import bs58 from "bs58";
import { getAddress } from "ethers";

import { SOLANA_CHAIN_ID, TON_CHAIN_ID } from "@/shared/constants/chains";

/** Base58 alphabet (Bitcoin / Solana) — no `0`, `O`, `I`, `l`. */
const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]+$/;
const SOLANA_BASE58_LENGTH_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const EVM_ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;
const SOLANA_PUBKEY_BYTES = 32;

/**
 * TON user-friendly address: 48 base64url chars. The first two encode flags + workchain —
 * `EQ`/`UQ` (mainnet bounceable/non-bounceable), `kQ`/`0Q` (testnet). Followed by the 32-byte
 * account id + CRC, base64url-encoded.
 */
const TON_FRIENDLY_ADDRESS_RE = /^[EUk0]Q[A-Za-z0-9_-]{46}$/;
/** TON raw address: `<workchain>:<64 hex>`, e.g. `0:abc…` or `-1:abc…`. */
const TON_RAW_ADDRESS_RE = /^-?\d+:[0-9a-fA-F]{64}$/;

/** True if `trimmed` decodes to a 32-byte base58 buffer (Solana public key). */
export function isValidSolanaReceiverAddress(trimmed: string): boolean {
  if (!SOLANA_BASE58_LENGTH_RE.test(trimmed)) return false;

  try {
    return bs58.decode(trimmed).length === SOLANA_PUBKEY_BYTES;
  } catch {
    return false;
  }
}

/** Accepts any `0x` + 40 hex (case-insensitive); ignores EIP-55 checksum. */
export function isValidEvmReceiverAddress(trimmed: string): boolean {
  return EVM_ADDRESS_RE.test(trimmed);
}

/**
 * True for a well-formed TON address (user-friendly base64url or raw `workchain:hex`).
 * Format-level only — does not verify the CRC of the friendly form (a future hardening could use `@ton/core`).
 */
export function isValidTonReceiverAddress(trimmed: string): boolean {
  return TON_FRIENDLY_ADDRESS_RE.test(trimmed) || TON_RAW_ADDRESS_RE.test(trimmed);
}

/** Loose TON-address detection for routing UI/wallet state (trims first); same format check as {@link isValidTonReceiverAddress}. */
export function isLikelyTonAddress(value: string): boolean {
  return isValidTonReceiverAddress(value.trim());
}

/** Canonical EIP-55 form for wallet RPC; null if not a valid EVM address. */
export function normalizeEvmReceiverAddress(trimmed: string): string | null {
  if (!isValidEvmReceiverAddress(trimmed)) return null;

  return getAddress(trimmed.toLowerCase());
}

export function isValidReceiverForDestinationChain(
  address: string,
  destinationChainId: number
): boolean {
  const t = address.trim();
  if (!t) return false;
  if (destinationChainId === SOLANA_CHAIN_ID) return isValidSolanaReceiverAddress(t);
  if (destinationChainId === TON_CHAIN_ID) return isValidTonReceiverAddress(t);

  return isValidEvmReceiverAddress(t);
}

export type RecipientAddressValidation =
  | { ok: true }
  | { ok: false; reason: "empty" | "invalid" | "wrong_chain_type" };

/** Validates a send/swap recipient against the selected asset's chain. */
export function validateRecipientForChain(
  address: string,
  chainId: number | null | undefined
): RecipientAddressValidation {
  const trimmed = address.trim();

  if (!trimmed) {
    return { ok: false, reason: "empty" };
  }

  if (chainId == null) {
    return { ok: false, reason: "invalid" };
  }

  if (isValidReceiverForDestinationChain(trimmed, chainId)) {
    return { ok: true };
  }

  const isSolanaChain = chainId === SOLANA_CHAIN_ID;
  const isTonChain = chainId === TON_CHAIN_ID;
  const isEvmChain = !isSolanaChain && !isTonChain;

  const looksEvm = /^0x[a-fA-F0-9]+$/.test(trimmed);
  const looksTon = isValidTonReceiverAddress(trimmed);
  const looksSolana =
    !trimmed.startsWith("0x") && !looksTon && BASE58_RE.test(trimmed) && trimmed.length >= 32;

  const wrongChainType =
    (isSolanaChain && (looksEvm || looksTon)) ||
    (isTonChain && (looksEvm || looksSolana)) ||
    (isEvmChain && (looksSolana || looksTon));

  if (wrongChainType) {
    return { ok: false, reason: "wrong_chain_type" };
  }

  return { ok: false, reason: "invalid" };
}
