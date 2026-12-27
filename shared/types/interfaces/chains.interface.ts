export interface Chain {
  id: number;
  name: string;
  logoUrl: string;
  chainId: number;
  chainLocalId: string;
  nativeTokenDecimals?: number;
  order: number;
}

export interface ChainDetailsById {
  chainId: string;
  chainName: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: string[];
  blockExplorerUrls: string[];
}
