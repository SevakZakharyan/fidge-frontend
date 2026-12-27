export interface TokenTransfer {
  token_symbol?: string | null;
  token_logo?: string | null;
  /** Token contract. Empty for a chain's native token. */
  address?: string | null;
  value_formatted: string;
  direction?: string;
}

export interface WalletTransaction {
  hash: string;
  category?: string;
  chainLocalId: string;
  blockTimestamp: string;
  transactionFee: string;
  swap?: { sent: TokenTransfer; received: TokenTransfer };
  erc20Transfers?: TokenTransfer[];
  nativeTransfers?: TokenTransfer[];
}
