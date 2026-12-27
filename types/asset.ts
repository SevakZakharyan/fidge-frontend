type Asset = {
  id: string;
  assetLocalId: string;
  name: string;
  logoSrc: string;
  symbol: string;
  platform: string;
  contractAddress: string;
  decimals: number;
  order?: number | null;
  favorite?: boolean;
  starredByUser?: boolean;
  isBlocked?: boolean;
  possibleSpam?: boolean;
  verifiedContract?: boolean;
  isTrusted?: boolean;
  /**
   * Transient ranking hint: set (to the wallet USD value, which may be 0) when the user holds a
   * balance in this token, so the modal list can float held assets to the top. Absent = not held.
   */
  heldUsdValue?: number;
};

export default Asset;
