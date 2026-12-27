// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";

import { makeStore } from "@/redux/store";
import useAssetsModal from "@/hooks/useAssetsModal";
import type Asset from "@/types/asset";

/**
 * Regression coverage for the token-modal infinite-scroll hardening:
 *   - a non-array / error / 429 find-assets response must NOT crash the list (root fix),
 *   - load-more must STOP (hasMore=false) on an error, a 429, or a page that adds no new rows,
 *   - load-more must be re-entrancy guarded so a fast scroll can't fire a runaway burst of requests.
 */

function asset(i: number) {
  return {
    id: `a${i}`,
    assetLocalId: `a${i}`,
    name: `Token ${i}`,
    logoSrc: "https://x/t.png",
    symbol: `TK${i}`,
    platform: "ethereum",
    contractAddress: `0x${i.toString(16).padStart(40, "0")}`,
    decimals: 18,
  };
}
const page = (n: number, start = 0) => Array.from({ length: n }, (_, i) => asset(start + i));

/** Route fetch by URL; find-assets is driven per-test via `findHandler`. */
let findHandler: (url: string) => { ok: boolean; status: number; body: unknown };
function installFetch() {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/assets/favorites")) {
      return { ok: true, status: 200, json: async () => [] } as Response;
    }
    if (url.includes("/assets/find-assets")) {
      const r = findHandler(url);

      return { ok: r.ok, status: r.status, json: async () => r.body } as Response;
    }

    return { ok: true, status: 200, json: async () => [] } as Response;
  });
}

function render() {
  const store = makeStore();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );

  return renderHook(() => useAssetsModal("all-networks"), { wrapper });
}

describe("useAssetsModal — infinite-scroll hardening", () => {
  beforeEach(() => {
    installFetch();
    localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not crash and yields an empty list when find-assets returns a non-array body", async () => {
    findHandler = () => ({ ok: true, status: 200, body: { error: "unexpected shape" } });
    const { result } = render();

    await act(async () => {
      await result.current.searchAssets("usdc");
    });

    expect(result.current.modalAssets).toEqual([]);
    // Nothing more to page through once the body isn't a real list.
    expect(result.current.hasMore).toBe(false);
  });

  it("stops paginating (hasMore=false) on a 429 without throwing", async () => {
    findHandler = () => ({ ok: false, status: 429, body: { message: "rate limited" } });
    const { result } = render();

    await act(async () => {
      await result.current.searchAssets("usdc");
    });

    expect(result.current.hasMore).toBe(false);
    expect(result.current.modalAssets).toEqual([]);
  });

  it("stops paginating when a load-more page adds no new rows (runaway guard)", async () => {
    // First page: a full 50 -> hasMore stays true. Load-more page: the SAME 50 (all duplicates).
    findHandler = () => ({ ok: true, status: 200, body: page(50) });
    const { result } = render();

    await act(async () => {
      await result.current.searchAssets("token");
    });
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    await act(async () => {
      await result.current.loadMoreAssets(); // returns duplicates -> no growth
    });

    expect(result.current.hasMore).toBe(false);
  });

  it("load-more is a no-op while the search term is shorter than 2 chars", async () => {
    findHandler = () => ({ ok: true, status: 200, body: page(50) });
    const fetchSpy = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const { result } = render();
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled()); // initial favorites load
    fetchSpy.mockClear();

    await act(async () => {
      await result.current.loadMoreAssets(); // searchValue is '' -> guarded
    });

    expect(fetchSpy).not.toHaveBeenCalledWith(expect.stringContaining("/assets/find-assets"));
  });

  it("re-entrancy guard: a burst of concurrent load-more calls fires only ONE page request", async () => {
    // First page of 50 so hasMore=true and load-more is eligible.
    let findCalls = 0;
    let resolveSlow: ((v: unknown) => void) | null = null;
    findHandler = (url) => {
      if (url.includes("skip=")) {
        findCalls++;
      }

      return { ok: true, status: 200, body: page(50) };
    };
    const { result } = render();
    await act(async () => {
      await result.current.searchAssets("token");
    });
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    // Make the next page hang so both calls overlap; the ref guard must reject the 2nd.
    const slow = new Promise((res) => {
      resolveSlow = res;
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/assets/find-assets") && url.includes("skip=")) {
        findCalls++;
        await slow;

        return { ok: true, status: 200, json: async () => page(50, 50) } as Response;
      }

      return { ok: true, status: 200, json: async () => [] } as Response;
    });

    findCalls = 0;
    await act(async () => {
      const a = result.current.loadMoreAssets();
      const b = result.current.loadMoreAssets(); // must be blocked by the in-flight ref
      resolveSlow?.({});
      await Promise.all([a, b]);
    });

    expect(findCalls).toBe(1);
  });

  it("keeps the newer results when an older search answers last", async () => {
    const pendingSearches = new Map<string, (assets: unknown[]) => void>();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input: RequestInfo | URL) => {
      const query = new URL(String(input), "https://api.test").searchParams.get("nameOrContract");
      const body = query
        ? await new Promise<unknown[]>((resolve) => pendingSearches.set(query, resolve))
        : [];

      return { ok: true, status: 200, json: async () => body } as Response;
    });
    const { result } = render();

    act(() => result.current.searchAssets("old"));
    act(() => result.current.searchAssets("new"));
    await act(async () => pendingSearches.get("new")?.([asset(2)]));
    await act(async () => pendingSearches.get("old")?.([asset(1)]));

    expect(result.current.modalAssets.map(({ id }) => id)).toEqual(["a2"]);
    expect(result.current.isLoading).toBe(false);
  });

  it("requests the second page after the first one, and appends it", async () => {
    const requestedOffsets: (string | null)[] = [];
    findHandler = (url) => {
      const offset = new URL(url, "https://api.test").searchParams.get("skip");
      requestedOffsets.push(offset);

      return { ok: true, status: 200, body: offset ? page(10, 50) : page(50) };
    };
    const { result } = render();
    await act(async () => result.current.searchAssets("token"));

    await act(async () => result.current.loadMoreAssets());

    expect(requestedOffsets).toEqual([null, "50"]);
    expect(result.current.modalAssets).toHaveLength(60);
    expect(result.current.hasMore).toBe(false);
  });

  it("stars a token, keeps it in the browser, and removes it again", async () => {
    findHandler = () => ({ ok: true, status: 200, body: page(2) });
    const { result } = render();
    await act(async () => result.current.searchAssets("token"));
    const storedIds = () =>
      JSON.parse(localStorage.getItem("favoriteAssets") ?? "[]").map(({ id }: Asset) => id);

    act(() => result.current.toggleFavorite(result.current.modalAssets[1]));

    expect(result.current.modalAssets.map(({ starredByUser }) => Boolean(starredByUser))).toEqual([
      false,
      true,
    ]);
    expect(storedIds()).toEqual(["a1"]);

    act(() => result.current.toggleFavorite(result.current.favoriteAssets[0]));

    expect(result.current.modalAssets.some(({ starredByUser }) => starredByUser)).toBe(false);
    expect(storedIds()).toEqual([]);
  });

  it("starts without favorites when the stored value is damaged", () => {
    localStorage.setItem("favoriteAssets", "{not json");

    expect(render().result.current.favoriteAssets).toEqual([]);
  });
});
