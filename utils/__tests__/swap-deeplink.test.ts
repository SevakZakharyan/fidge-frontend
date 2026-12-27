import { describe, it, expect } from "vitest";

import {
  buildSwapDeeplink,
  parseSwapDeeplink,
  SWAP_DEEPLINK_PARAMS,
  type SwapDeeplink,
} from "@/utils/swap-deeplink";

/**
 * Regression + corner-case coverage for the landing quick-swap → /swap handoff contract.
 * The widget BUILDS the deeplink; SwapTab PARSES it on mount. If these two ever drift, the pair
 * silently fails to prefill, so the round-trip is the property that matters most.
 */

const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

describe("buildSwapDeeplink", () => {
  it("builds a full query string for a complete pair + amount", () => {
    const href = buildSwapDeeplink({
      from: "native",
      fromChain: 1,
      to: USDC,
      toChain: 1,
      amount: "0.05",
    });

    const [path, query] = href.split("?");
    expect(path).toBe("/swap");

    const p = new URLSearchParams(query);
    expect(p.get("from")).toBe("native");
    expect(p.get("fromChain")).toBe("1");
    expect(p.get("to")).toBe(USDC);
    expect(p.get("toChain")).toBe("1");
    expect(p.get("amount")).toBe("0.05");
  });

  it("omits the amount param entirely when amount is missing/empty/whitespace", () => {
    for (const amount of [undefined, null, "", "   "]) {
      const href = buildSwapDeeplink({
        from: "native",
        fromChain: 1,
        to: USDC,
        toChain: 1,
        amount,
      });
      const p = new URLSearchParams(href.split("?")[1]);
      expect(p.has("amount"), `amount=${JSON.stringify(amount)}`).toBe(false);
      // ...but the rest of the pair is still present.
      expect(p.get("from")).toBe("native");
      expect(p.get("to")).toBe(USDC);
    }
  });

  it("trims a padded amount", () => {
    const href = buildSwapDeeplink({
      from: "native",
      fromChain: 1,
      to: USDC,
      toChain: 1,
      amount: "  1.5  ",
    });
    expect(new URLSearchParams(href.split("?")[1]).get("amount")).toBe("1.5");
  });

  it.each([
    ["missing from", { from: null, fromChain: 1, to: USDC, toChain: 1, amount: "1" }],
    ["missing to", { from: "native", fromChain: 1, to: null, toChain: 1, amount: "1" }],
    ["missing fromChain", { from: "native", fromChain: null, to: USDC, toChain: 1, amount: "1" }],
    ["missing toChain", { from: "native", fromChain: 1, to: USDC, toChain: null, amount: "1" }],
    ["empty everything", {}],
  ])("returns the bare base path (no query) when the pair is incomplete: %s", (_label, input) => {
    expect(buildSwapDeeplink(input)).toBe("/swap");
  });

  it("honours a custom base path", () => {
    const href = buildSwapDeeplink(
      { from: "native", fromChain: 1, to: USDC, toChain: 1, amount: "1" },
      "/es/swap"
    );
    expect(href.startsWith("/es/swap?")).toBe(true);
  });

  it("treats chainId 0 as present (0 != null), not as missing", () => {
    const href = buildSwapDeeplink({ from: "a", fromChain: 0, to: "b", toChain: 0, amount: "1" });
    const p = new URLSearchParams(href.split("?")[1]);
    expect(p.get("fromChain")).toBe("0");
    expect(p.get("toChain")).toBe("0");
  });

  it("uses the shared param names from SWAP_DEEPLINK_PARAMS", () => {
    const href = buildSwapDeeplink({
      from: "native",
      fromChain: 1,
      to: USDC,
      toChain: 137,
      amount: "1",
    });
    const p = new URLSearchParams(href.split("?")[1]);
    expect(p.get(SWAP_DEEPLINK_PARAMS.toChain)).toBe("137");
  });
});

describe("parseSwapDeeplink", () => {
  const params = (obj: Record<string, string>) => new URLSearchParams(obj);

  it("parses a complete deeplink with numeric chains + trimmed amount", () => {
    const result = parseSwapDeeplink(
      params({ from: "native", fromChain: "1", to: USDC, toChain: "137", amount: " 2.5 " })
    );
    expect(result).toEqual<SwapDeeplink>({
      from: "native",
      fromChain: 1,
      to: USDC,
      toChain: 137,
      amount: "2.5",
    });
  });

  it("defaults amount to empty string when the param is absent", () => {
    const result = parseSwapDeeplink(
      params({ from: "native", fromChain: "1", to: USDC, toChain: "1" })
    );
    expect(result?.amount).toBe("");
  });

  it.each([
    ["null source", null],
    ["undefined source", undefined],
  ])("returns null for a %s", (_label, src) => {
    expect(parseSwapDeeplink(src as null | undefined)).toBeNull();
  });

  it.each([
    ["missing from", { fromChain: "1", to: USDC, toChain: "1" }],
    ["missing to", { from: "native", fromChain: "1", toChain: "1" }],
    ["missing fromChain", { from: "native", to: USDC, toChain: "1" }],
    ["missing toChain", { from: "native", fromChain: "1", to: USDC }],
    ["empty from string", { from: "", fromChain: "1", to: USDC, toChain: "1" }],
    ["non-numeric fromChain", { from: "native", fromChain: "abc", to: USDC, toChain: "1" }],
    ["non-numeric toChain", { from: "native", fromChain: "1", to: USDC, toChain: "x" }],
  ])("returns null for malformed params: %s", (_label, obj) => {
    expect(parseSwapDeeplink(params(obj as Record<string, string>))).toBeNull();
  });

  it("ignores unrelated extra params", () => {
    const result = parseSwapDeeplink(
      params({
        from: "native",
        fromChain: "1",
        to: USDC,
        toChain: "1",
        utm_source: "x",
        foo: "bar",
      })
    );
    expect(result?.from).toBe("native");
  });

  it("accepts any object exposing a get() (not just URLSearchParams)", () => {
    const store: Record<string, string> = {
      from: "native",
      fromChain: "10",
      to: USDC,
      toChain: "10",
    };
    const result = parseSwapDeeplink({ get: (k: string) => store[k] ?? null });
    expect(result).toMatchObject({ from: "native", fromChain: 10, toChain: 10 });
  });
});

describe("build → parse round-trip (the property SwapTab depends on)", () => {
  it.each<[string, Parameters<typeof buildSwapDeeplink>[0], SwapDeeplink]>([
    [
      "EVM same-chain with amount",
      { from: "native", fromChain: 1, to: USDC, toChain: 1, amount: "0.05" },
      { from: "native", fromChain: 1, to: USDC, toChain: 1, amount: "0.05" },
    ],
    [
      "cross-chain, no amount",
      { from: USDC, fromChain: 1, to: "native", toChain: 137, amount: "" },
      { from: USDC, fromChain: 1, to: "native", toChain: 137, amount: "" },
    ],
    [
      "solana chain id 501",
      { from: "native", fromChain: 501, to: USDC, toChain: 1, amount: "3" },
      { from: "native", fromChain: 501, to: USDC, toChain: 1, amount: "3" },
    ],
  ])("%s survives a build → parse cycle unchanged", (_label, input, expected) => {
    const href = buildSwapDeeplink(input);
    const parsed = parseSwapDeeplink(new URLSearchParams(href.split("?")[1]));
    expect(parsed).toEqual(expected);
  });

  it("an incomplete build (bare /swap) parses back to null", () => {
    const href = buildSwapDeeplink({ from: "native", fromChain: 1 }); // missing to/toChain
    const parsed = parseSwapDeeplink(new URLSearchParams(href.split("?")[1] ?? ""));
    expect(parsed).toBeNull();
  });
});
