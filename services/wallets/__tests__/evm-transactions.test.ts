import type { BrowserProvider } from "ethers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  resolveRecipient,
  toWalletTransaction,
  waitForTransaction,
} from "@/services/wallets/evm-transactions";

const minedReceipt = (status: number) => ({ status, confirmations: async () => 1 });

const providerWith = (getTransactionReceipt: () => Promise<unknown>) =>
  ({ getTransactionReceipt }) as unknown as BrowserProvider;

describe("toWalletTransaction", () => {
  it("converts decimal amounts to hex and keeps everything else", () => {
    expect(
      toWalletTransaction({ to: "0xto", data: "0xdata", value: "255", gas: 21000, gasPrice: "0x1" })
    ).toEqual({ to: "0xto", data: "0xdata", value: "0xff", gas: "0x5208", gasPrice: "0x1" });
  });

  it("keeps amounts above the safe integer range exact", () => {
    expect(toWalletTransaction({ value: "123456789012345678901" }).value).toBe(
      `0x${BigInt("123456789012345678901").toString(16)}`
    );
  });

  it("leaves out amounts the backend did not set", () => {
    expect(toWalletTransaction({ to: "0xto", gas: null, value: "" })).toEqual({ to: "0xto" });
  });
});

describe("waitForTransaction", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each([
    [1, true],
    [0, false],
  ])("resolves a mined transaction with status %i to %s", async (status, isSuccessful) => {
    const result = waitForTransaction(
      providerWith(async () => minedReceipt(status)),
      "0xhash"
    );
    await vi.runAllTimersAsync();

    await expect(result).resolves.toBe(isSuccessful);
  });

  it("keeps asking while the transaction is pending or a request fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const getReceipt = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error("RPC is down"))
      .mockResolvedValue(minedReceipt(1));
    const result = waitForTransaction(providerWith(getReceipt), "0xhash");
    await vi.runAllTimersAsync();

    await expect(result).resolves.toBe(true);
    expect(getReceipt).toHaveBeenCalledTimes(3);
  });

  it("throws when the transaction is never mined", async () => {
    const result = expect(
      waitForTransaction(
        providerWith(async () => null),
        "0xhash",
        9000
      )
    ).rejects.toThrow("Transaction 0xhash confirmation timed out after 9 seconds");
    await vi.runAllTimersAsync();

    await result;
  });
});

describe("resolveRecipient", () => {
  const resolverFor = (address: string | null) =>
    ({ resolveName: vi.fn(async () => address) }) as unknown as BrowserProvider;

  it("uses an address as it is", async () => {
    const provider = resolverFor(null);

    await expect(resolveRecipient(provider, "0xabc")).resolves.toBe("0xabc");
    expect(provider.resolveName).not.toHaveBeenCalled();
  });

  it("looks up an ENS name", async () => {
    await expect(resolveRecipient(resolverFor("0xabc"), "vitalik.eth")).resolves.toBe("0xabc");
  });

  it("refuses a name nobody owns", async () => {
    await expect(resolveRecipient(resolverFor(null), "nobody.eth")).rejects.toThrow(
      "Invalid recipient address or ENS name: nobody.eth"
    );
  });
});
