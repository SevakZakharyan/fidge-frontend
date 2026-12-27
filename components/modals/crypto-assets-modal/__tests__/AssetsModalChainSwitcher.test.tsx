// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { Provider } from "react-redux";

vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));
vi.mock("next/image", () => ({
  default: (p: Record<string, unknown>) => React.createElement("img", p),
}));
// Analytics must not hit the network in tests.

import { makeStore } from "@/redux/store";
import { setChains } from "@/redux/features/chainsSlice";
import { setChain } from "@/redux/features/tradeChainSlice";
import AssetsModalChainSwitcher from "@/components/modals/crypto-assets-modal/AssetsModalChainSwitcher";
import { SOLANA_CHAIN_ID, TON_CHAIN_ID, type Chain } from "@/shared";

const mkChain = (over: Partial<Chain>): Chain => ({
  id: 0,
  name: "X",
  logoUrl: "",
  chainId: 0,
  chainLocalId: "x",
  order: 0,
  ...over,
});

const CHAINS: Record<string, Chain> = {
  "all-networks": mkChain({
    id: 0,
    name: "All",
    chainId: -1,
    chainLocalId: "all-networks",
    order: 0,
  }),
  ethereum: mkChain({ id: 1, name: "Ethereum", chainId: 1, chainLocalId: "ethereum", order: 1 }),
  "polygon-pos": mkChain({
    id: 2,
    name: "Polygon",
    chainId: 137,
    chainLocalId: "polygon-pos",
    order: 2,
  }),
  solana: mkChain({
    id: 3,
    name: "Solana",
    chainId: SOLANA_CHAIN_ID,
    chainLocalId: "solana",
    order: 3,
  }),
  "the-open-network": mkChain({
    id: 4,
    name: "TON",
    chainId: TON_CHAIN_ID,
    chainLocalId: "the-open-network",
    order: 4,
  }),
};

/**
 * Render the switcher with a store whose SHARED tradeChain deliberately differs from the per-instance
 * `selectedChainLocalId` prop, so we can prove the component reads the prop (local filter) — never the store.
 */
function renderSwitcher(props: {
  selectedChainLocalId: string;
  onSelectChain: (id: string) => void;
  isChainDisabled?: (chainId?: number | null) => boolean;
  storeTradeChain?: string;
}) {
  const store = makeStore();
  store.dispatch(setChains(CHAINS));
  store.dispatch(setChain({ chainLocalId: props.storeTradeChain ?? "polygon-pos" }));

  render(
    <Provider store={store}>
      <AssetsModalChainSwitcher
        selectedChainLocalId={props.selectedChainLocalId}
        onSelectChain={props.onSelectChain}
        isChainDisabled={props.isChainDisabled}
      />
    </Provider>
  );

  return store;
}

describe("AssetsModalChainSwitcher — LOCAL per-instance filter (decoupled from shared tradeChain)", () => {
  it("shows the selected network from the PROP, not from the shared store tradeChain", () => {
    // Prop says Ethereum; the shared store says Solana — the trigger must show Ethereum.
    renderSwitcher({
      selectedChainLocalId: "ethereum",
      onSelectChain: () => {},
      storeTradeChain: "solana",
    });

    expect(screen.getByRole("button", { name: /Ethereum/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Solana/ })).toBeNull();
  });

  it("selecting a network calls onSelectChain and does NOT write shared state (no setChain dispatch)", () => {
    const onSelectChain = vi.fn();
    const store = renderSwitcher({
      selectedChainLocalId: "all-networks",
      onSelectChain,
      storeTradeChain: "polygon-pos",
    });

    // Open the dropdown, click "Ethereum".
    fireEvent.click(screen.getByRole("button", { name: /select\.network|networks\.all|All/ }));
    const listbox = screen.getByRole("listbox");
    fireEvent.click(within(listbox).getByRole("option", { name: /Ethereum/ }));

    // The picker's own filter is updated via the callback...
    expect(onSelectChain).toHaveBeenCalledWith("ethereum");
    // ...and the SHARED tradeChain is untouched, so a second picker instance can never be clobbered.
    expect(store.getState().tradeChain.chainLocalId).toBe("polygon-pos");
  });

  it("greys & blocks a disabled network (matrix): clicking it does not select", () => {
    const onSelectChain = vi.fn();
    // Disable Solana (as if the source were EVM/TON).
    renderSwitcher({
      selectedChainLocalId: "all-networks",
      onSelectChain,
      isChainDisabled: (chainId) => chainId === SOLANA_CHAIN_ID,
    });

    fireEvent.click(screen.getByRole("button", { name: /select\.network|networks\.all|All/ }));
    const listbox = screen.getByRole("listbox");
    const solanaOption = within(listbox).getByRole("option", { name: /Solana/ });

    expect(solanaOption.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(solanaOption);
    expect(onSelectChain).not.toHaveBeenCalled();
  });
});
