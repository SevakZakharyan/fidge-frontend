// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { Provider } from "react-redux";

vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));
vi.mock("next/image", () => ({
  default: (p: Record<string, unknown>) => React.createElement("img", p),
}));

import { makeStore } from "@/redux/store";
import AssetsList from "@/components/modals/crypto-assets-modal/AssetsList";
import type Asset from "@/types/asset";

// jsdom has neither IntersectionObserver (the list arms one for infinite scroll) nor
// Element.scrollTo (called on search/chain change) — stub both.
beforeAll(() => {
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }

  (globalThis as any).IntersectionObserver = IO as any;

  (window.HTMLElement.prototype as any).scrollTo = () => {};
});

const mkAsset = (over: Partial<Asset>): Asset => ({
  id: "id",
  assetLocalId: "id",
  name: "Token",
  logoSrc: "https://x/t.png",
  symbol: "TKN",
  platform: "ethereum",
  contractAddress: "0x0000000000000000000000000000000000000001",
  decimals: 18,
  isTrusted: true,
  ...over,
});

const evmUsdc = mkAsset({
  id: "usdc-eth",
  assetLocalId: "usdc-eth",
  name: "USD Coin",
  symbol: "USDC",
  platform: "ethereum",
  contractAddress: "0x00000000000000000000000000000000000000e1",
});
const solUsdc = mkAsset({
  id: "usdc-sol",
  assetLocalId: "usdc-sol",
  name: "USD Coin (Solana)",
  symbol: "USDCSOL",
  platform: "solana",
  contractAddress: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
});

function renderList(opts: {
  isAssetDisabled?: (a: Asset) => string | null;
  selectAsset: (a: Asset) => void;
}) {
  const store = makeStore();

  return render(
    <Provider store={store}>
      <AssetsList
        assets={[evmUsdc, solUsdc]}
        onSelect={opts.selectAsset}
        onToggleFavorite={() => {}}
        onLoadMore={() => {}}
        selectedAsset={null}
        searchValue="usdc"
        isLoading={false}
        hasMore={false}
        chainLocalId="all-networks"
        getDisabledReason={opts.isAssetDisabled}
      />
    </Provider>
  );
}

describe("AssetsList — EVM↔Solana disable predicate (greyed items)", () => {
  let selectAsset: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    selectAsset = vi.fn();
  });

  it("greys + disables the row the predicate flags, and shows its inline hint", () => {
    renderList({
      selectAsset,
      isAssetDisabled: (a) => (a.platform === "solana" ? "evmSolanaCrossChainDisabledShort" : null),
    });

    const disabledRow = screen.getByText("USD Coin (Solana)").closest("li")!;
    expect(disabledRow).toHaveAttribute("aria-disabled", "true");
    expect(disabledRow.className).toContain("opacity-40");
    expect(disabledRow.className).toContain("cursor-not-allowed");
    expect(within(disabledRow).getByText("evmSolanaCrossChainDisabledShort")).toBeInTheDocument();
  });

  it("blocks selection of a disabled row but allows the enabled one", () => {
    renderList({
      selectAsset,
      isAssetDisabled: (a) => (a.platform === "solana" ? "evmSolanaCrossChainDisabledShort" : null),
    });

    fireEvent.click(screen.getByText("USD Coin (Solana)").closest("li")!);
    expect(selectAsset).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("USD Coin").closest("li")!);
    expect(selectAsset).toHaveBeenCalledTimes(1);
    expect(selectAsset.mock.calls[0][0].platform).toBe("ethereum");
  });

  it("leaves every row selectable when no predicate is supplied", () => {
    renderList({ selectAsset });

    const solRow = screen.getByText("USD Coin (Solana)").closest("li")!;
    expect(solRow).not.toHaveAttribute("aria-disabled");

    fireEvent.click(solRow);
    expect(selectAsset).toHaveBeenCalledTimes(1);
  });
});
