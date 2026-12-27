import { describe, expect, it } from "vitest";

import { CHAIN_DETAILS_BY_ID } from "../chains";

describe("CHAIN_DETAILS_BY_ID", () => {
  // Wallets are asked to switch to the hex id, so a mismatch would move users to another network.
  it.each(Object.entries(CHAIN_DETAILS_BY_ID))(
    "chain %s has the matching hex chain id",
    (chainId, details) => {
      expect(Number(details.chainId)).toBe(Number(chainId));
    }
  );
});
