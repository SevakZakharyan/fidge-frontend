/** `0x1234567890abcdef` → `0x12345....bcdef`. Short texts are returned as they are. */
export const shortenAddress = (address: string): string =>
  address.length <= 12 ? address : `${address.slice(0, 7)}....${address.slice(-5)}`;
