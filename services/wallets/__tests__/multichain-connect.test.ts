import { describe, it, expect, vi } from "vitest";

import { attachSecondNamespace, chainTypeFromNamespace } from "../multichain-connect";

describe("chainTypeFromNamespace", () => {
  it("maps solana namespace to solana", () => {
    expect(chainTypeFromNamespace("solana")).toBe("solana");
  });

  it("maps eip155 (and anything non-solana) to evm", () => {
    expect(chainTypeFromNamespace("eip155")).toBe("evm");
    expect(chainTypeFromNamespace("bip122")).toBe("evm");
  });
});

describe("attachSecondNamespace", () => {
  it("attaches the EVM namespace when Solana was connected first, then restores Solana", async () => {
    const connect = vi.fn().mockResolvedValue(undefined);
    const switchToChainType = vi.fn().mockResolvedValue(undefined);

    await attachSecondNamespace({ connect, switchToChainType, firstChainType: "solana" });

    // Switch to the OTHER namespace to grab its connector, connect it, then restore the first.
    expect(switchToChainType.mock.calls).toEqual([["evm"], ["solana"]]);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("attaches the Solana namespace when EVM was connected first, then restores EVM", async () => {
    const connect = vi.fn().mockResolvedValue(undefined);
    const switchToChainType = vi.fn().mockResolvedValue(undefined);

    await attachSecondNamespace({ connect, switchToChainType, firstChainType: "evm" });

    expect(switchToChainType.mock.calls).toEqual([["solana"], ["evm"]]);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("reports and swallows a second-connect failure, still restoring the first namespace", async () => {
    const connect = vi.fn().mockRejectedValue(new Error("Unsupported account"));
    const switchToChainType = vi.fn().mockResolvedValue(undefined);
    const onUnavailable = vi.fn();

    // Never throws — a Solana-only account simply keeps its one namespace.
    await attachSecondNamespace({
      connect,
      switchToChainType,
      firstChainType: "solana",
      onUnavailable,
    });

    expect(onUnavailable).toHaveBeenCalledOnce();
    // The first namespace is still restored as active even after the failed second connect.
    expect(switchToChainType).toHaveBeenLastCalledWith("solana");
  });

  it("tolerates the restore switch failing", async () => {
    const connect = vi.fn().mockResolvedValue(undefined);
    const switchToChainType = vi
      .fn()
      .mockResolvedValueOnce(undefined) // switch to 'evm'
      .mockRejectedValueOnce(new Error("boom")); // restore to 'solana' fails

    await expect(
      attachSecondNamespace({ connect, switchToChainType, firstChainType: "solana" })
    ).resolves.toBeUndefined();
  });
});
