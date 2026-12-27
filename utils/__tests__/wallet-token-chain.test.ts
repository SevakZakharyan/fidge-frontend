import { describe, it, expect } from "vitest";

import type { Chain } from "@/shared";
import type { WalletToken } from "@/redux/features/walletSlice";
import { resolveTokenChainBadge } from "@/utils/wallet-token-chain";

function makeChain(overrides: Partial<Chain> = {}): Chain {
  return {
    id: 1,
    name: "Ethereum",
    logoUrl: "https://cdn.example/ethereum.png",
    chainId: 1,
    chainLocalId: "ethereum",
    order: 0,
    ...overrides,
  };
}

const CHAINS: Record<string, Chain> = {
  ethereum: makeChain(),
  "polygon-pos": makeChain({
    id: 137,
    name: "Polygon",
    logoUrl: "https://cdn.example/polygon.png",
    chainId: 137,
    chainLocalId: "polygon-pos",
    order: 1,
  }),
  solana: makeChain({
    id: 1399811149,
    name: "Solana",
    logoUrl: "https://cdn.example/solana.png",
    chainId: 1399811149,
    chainLocalId: "solana",
    order: 2,
  }),
};

function token(chainLocalId: string): Pick<WalletToken, "chainLocalId"> {
  return { chainLocalId };
}

describe("resolveTokenChainBadge", () => {
  it("resolves an EVM token to its chain name + logo", () => {
    expect(resolveTokenChainBadge(token("ethereum"), CHAINS)).toEqual({
      name: "Ethereum",
      logoUrl: "https://cdn.example/ethereum.png",
    });
  });

  it("distinguishes same-symbol tokens on different chains", () => {
    const ethUsdc = resolveTokenChainBadge(token("ethereum"), CHAINS);
    const polyUsdc = resolveTokenChainBadge(token("polygon-pos"), CHAINS);

    expect(ethUsdc?.name).toBe("Ethereum");
    expect(polyUsdc?.name).toBe("Polygon");
    expect(ethUsdc).not.toEqual(polyUsdc);
  });

  it("resolves Solana tokens to the Solana network", () => {
    expect(resolveTokenChainBadge(token("solana"), CHAINS)).toEqual({
      name: "Solana",
      logoUrl: "https://cdn.example/solana.png",
    });
  });

  it("returns null for an unknown chain so the badge is omitted", () => {
    expect(resolveTokenChainBadge(token("made-up-chain"), CHAINS)).toBeNull();
  });

  it("returns null when the token carries no chainLocalId", () => {
    expect(resolveTokenChainBadge(token(""), CHAINS)).toBeNull();
  });

  it("returns null when the resolved chain has no logo", () => {
    const chains = { ethereum: makeChain({ logoUrl: "" }) };
    expect(resolveTokenChainBadge(token("ethereum"), chains)).toBeNull();
  });
});
