// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";

import en from "@/messages/en.json";

vi.mock("next-intl", () => ({
  useTranslations: (ns: string) => (key: string) => {
    const root = ns ? (en as Record<string, unknown>)[ns] : (en as Record<string, unknown>);
    const resolved = key
      .split(".")
      .reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], root);

    return typeof resolved === "string" ? resolved : key;
  },
}));
vi.mock("next/image", () => ({
  default: (p: Record<string, unknown>) => React.createElement("img", p),
}));

import { makeStore } from "@/redux/store";
import { setAsset } from "@/redux/features/tradeAssetsSlice";
import { setTradeDetails } from "@/redux/features/swapQuoteDetailsSlice";
import TransactionDetails from "@/components/tabs/TransactionDetails";

const SOLANA_USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const REFUND_NOTE = en.TransactionDetails.networkCost.solanaRefundNote;

function renderDetails(opts: {
  fromChainId: number;
  toChainId: number;
  networkCost: string;
  refundable?: string;
}) {
  const store = makeStore();
  store.dispatch(
    setAsset({
      tabName: "swapFrom",
      logoUrl: null,
      symbol: "USDC",
      contractAddress: opts.fromChainId === 501 ? SOLANA_USDC : "0xusdc",
      chainId: opts.fromChainId,
      amount: "1",
    })
  );
  store.dispatch(
    setAsset({
      tabName: "swapTo",
      logoUrl: null,
      symbol: "SOL",
      contractAddress: "native",
      chainId: opts.toChainId,
      amount: "0.005",
    })
  );
  store.dispatch(
    setTradeDetails({
      feePercent: 0.25,
      feeAmount: "0.01",
      maxSlippagePercent: 0.5,
      autoMaxSlippage: true,
      receivingAtLeast: "0.005",
      gasCostInNativeToken: "0",
      networkCost: opts.networkCost,
      refundableNetworkCostInNativeToken: opts.refundable,
      maxImpactReached: false,
    })
  );

  return render(
    <Provider store={store}>
      <TransactionDetails />
    </Provider>
  );
}

describe("TransactionDetails — Solana refundable-deposit note (gated on the backend refundable field)", () => {
  it("shows the note when the backend reports a refundable deposit (> 0) — e.g. USDC→SOL", () => {
    renderDetails({ fromChainId: 501, toChainId: 501, networkCost: "0.07", refundable: "0.00204" });
    expect(screen.getByText(REFUND_NOTE)).toBeInTheDocument();
  });

  // The bug: SOL→token has a real (small) fee and NO refundable deposit — the note must be hidden.
  it("does NOT show the note for a SOL→token swap with no refundable deposit (field absent)", () => {
    renderDetails({ fromChainId: 501, toChainId: 501, networkCost: "0.07" });
    expect(screen.queryByText(REFUND_NOTE)).toBeNull();
  });

  it("does NOT show the note when the refundable field is explicitly 0", () => {
    renderDetails({ fromChainId: 501, toChainId: 501, networkCost: "0.07", refundable: "0" });
    expect(screen.queryByText(REFUND_NOTE)).toBeNull();
  });

  it("does NOT show the note for an EVM-only swap (no refundable field)", () => {
    renderDetails({ fromChainId: 1, toChainId: 137, networkCost: "2.50" });
    expect(screen.queryByText(REFUND_NOTE)).toBeNull();
  });

  it("does NOT show the note when the network cost is free (0.00) and there is no refundable deposit", () => {
    renderDetails({ fromChainId: 501, toChainId: 501, networkCost: "0.00" });
    expect(screen.queryByText(REFUND_NOTE)).toBeNull();
  });
});

const FREE_LABEL = en.TransactionDetails.networkCost.free;

describe("TransactionDetails — network-cost display renders across ranges (incl. the corrected smaller value)", () => {
  it("renders a normal value (the corrected ~$0.07, same branch as the old $0.16) as a dollar amount", () => {
    renderDetails({ fromChainId: 501, toChainId: 501, networkCost: "0.07" });
    expect(screen.getByText("$0.07")).toBeInTheDocument();
  });

  it('renders a sub-cent value as "<0.01"', () => {
    renderDetails({ fromChainId: 501, toChainId: 501, networkCost: "0.005" });
    expect(screen.getByText("<0.01")).toBeInTheDocument();
  });

  it("renders a zero network cost as the Free label", () => {
    renderDetails({ fromChainId: 1, toChainId: 137, networkCost: "0.00" });
    expect(screen.getByText(FREE_LABEL)).toBeInTheDocument();
  });
});
