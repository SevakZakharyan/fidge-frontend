// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import DemoWalletDialog from "@/demo/components/DemoWalletDialog";
import { requestDemoApproval, type DemoApprovalRequest } from "@/demo/wallet/approval-request";
import { locales } from "@/i18n/config";
import englishMessages from "@/messages/en.json";

const SWAP_REQUEST: DemoApprovalRequest = {
  action: "swap",
  values: { from: "1 ETH", to: "3,400 USDC" },
  network: "Ethereum",
};

const openDialog = () => {
  render(
    <NextIntlClientProvider locale="en" messages={englishMessages}>
      <DemoWalletDialog />
    </NextIntlClientProvider>
  );

  let approval!: Promise<boolean>;
  act(() => {
    approval = requestDemoApproval(SWAP_REQUEST);
  });

  return approval;
};

describe("DemoWalletDialog", () => {
  it("describes the simulated request and resolves with the approval", async () => {
    const approval = openDialog();

    expect(screen.getByRole("dialog")).toHaveTextContent("Swap 1 ETH for 3,400 USDC?");
    expect(screen.getByRole("dialog")).toHaveTextContent("Simulated request");

    fireEvent.click(screen.getByText("Approve"));

    await expect(approval).resolves.toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["the reject button", () => fireEvent.click(screen.getByText("Reject"))],
    ["the Escape key", () => fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })],
  ])("treats %s as a rejection", async (_case, dismiss) => {
    const approval = openDialog();

    dismiss();

    await expect(approval).resolves.toBe(false);
  });
});

const listKeys = (messages: object, prefix = ""): string[] =>
  Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "object" ? listKeys(value, `${prefix}${key}.`) : `${prefix}${key}`
  );

describe("translations", () => {
  it.each(locales.filter((locale) => locale !== "en"))(
    "%s covers every English key",
    async (locale) => {
      const { default: messages } = await import(`../../messages/${locale}.json`);
      const translatedKeys = new Set(listKeys(messages));

      expect(listKeys(englishMessages).filter((key) => !translatedKeys.has(key))).toEqual([]);
    }
  );
});
