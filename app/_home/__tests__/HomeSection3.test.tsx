// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import HomeSection3 from "../HomeSection3";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/components/carousels/embla/HomePriceChangesEmblaCarousel", () => ({
  default: ({ slides }: { slides: object[] }) => (
    <div data-testid="price-carousel">{slides.length} slides</div>
  ),
}));

function stubFetch(implementation: () => Promise<unknown>) {
  const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => implementation());
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

describe("HomeSection3 (home price cards)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders the price carousel with the API assets", async () => {
    const fetchMock = stubFetch(async () => ({
      ok: true,
      json: async () => [{ id: "ethereum" }, { id: "solana" }],
    }));

    render(await HomeSection3());

    expect(screen.getByTestId("price-carousel").textContent).toBe("2 slides");
    expect(screen.getByText("HomeSection3.title")).toBeTruthy();
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/assets\/top-volatile$/);
  });

  it.each([
    [
      "the API responds with an error status",
      () => Promise.resolve({ ok: false, status: 500, json: async () => ({}) }),
    ],
    ["the request itself fails", () => Promise.reject(new Error("ECONNREFUSED"))],
    ["the API returns no assets", () => Promise.resolve({ ok: true, json: async () => [] })],
    [
      "the API returns a malformed payload",
      () => Promise.resolve({ ok: true, json: async () => ({ statusCode: 500 }) }),
    ],
  ])("renders nothing instead of throwing when %s", async (_label, implementation) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubFetch(implementation);

    await expect(HomeSection3()).resolves.toBeNull();
  });
});
