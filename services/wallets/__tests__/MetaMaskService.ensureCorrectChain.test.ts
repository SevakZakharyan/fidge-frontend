import type { MetaMaskSDK } from "@metamask/sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type StatusUpdate, SwapStatus } from "@/types/swap";

vi.mock("@metamask/connect-multichain", () => ({ createMultichainClient: vi.fn() }));
vi.mock("@/utils/sleep", () => ({ sleep: vi.fn(async () => {}) }));

import MetaMaskService from "../MetaMaskService";

const POLYGON = { id: 137, hexId: "0x89" };

const createService = (switchChain: (method: string) => void) => {
  let activeChainId = "0x1";
  const requestedMethods: string[] = [];
  const request = async ({ method }: { method: string }) => {
    if (method === "eth_chainId") return activeChainId;

    requestedMethods.push(method);
    switchChain(method);
    activeChainId = POLYGON.hexId;

    return null;
  };
  const statuses: StatusUpdate[] = [];
  const service = new MetaMaskService();
  service.initSdk({ getProvider: () => ({ request }) } as unknown as MetaMaskSDK);
  service.setStatusCallback((update) => statuses.push(update));

  return { service, requestedMethods, statuses };
};

describe("MetaMaskService.ensureCorrectChain", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it.each([1, 501])("asks for nothing when no switch is needed (chain %i)", async (chainId) => {
    const { service, requestedMethods } = createService(() => {});

    await service.ensureCorrectChain(chainId, false);

    expect(requestedMethods).toEqual([]);
  });

  it("switches the network and reports both steps", async () => {
    const { service, requestedMethods, statuses } = createService(() => {});

    await service.ensureCorrectChain(POLYGON.id, false);

    expect(requestedMethods).toEqual(["wallet_switchEthereumChain"]);
    expect(statuses).toEqual([
      { status: SwapStatus.REQUESTED, message: "SwapConfirmation.chain.switching" },
      { status: SwapStatus.REQUESTED, message: "SwapConfirmation.chain.switched" },
    ]);
  });

  it("adds a network the wallet does not know yet", async () => {
    const { service, requestedMethods } = createService((method) => {
      if (method === "wallet_switchEthereumChain") throw { code: 4902 };
    });

    await service.ensureCorrectChain(POLYGON.id, true);

    expect(requestedMethods).toEqual(["wallet_switchEthereumChain", "wallet_addEthereumChain"]);
  });

  it.each([
    [{ code: 4001 }, "SwapConfirmation.chain.rejectedSwitchByUser"],
    [new Error("RPC is down"), "SwapConfirmation.chain.cantSwitch"],
  ])("explains why the switch failed (%j)", async (walletError, messageKey) => {
    const { service } = createService(() => {
      throw walletError;
    });

    await expect(service.ensureCorrectChain(POLYGON.id, false)).rejects.toThrow(messageKey);
  });
});
