// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/utils/sleep", () => ({
  sleep: vi.fn(() => Promise.resolve()),
}));
vi.mock("@/utils/toast", () => ({
  toastError: vi.fn(),
  toastInfo: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/demo/wallet/approval-request", () => ({ requestDemoApproval: vi.fn() }));

import { createDemoState, getDemoState, updateDemoState } from "@/demo/state";
import { requestDemoApproval } from "@/demo/wallet/approval-request";
import DemoWalletService from "@/demo/wallet/DemoWalletService";
import { type SendTokenParams, type SwapParams, SwapStatus } from "@/types/swap";
import { toastError } from "@/utils/toast";

const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const ETH_KEY = "ethereum:native";
const USDC_KEY = `ethereum:${USDC}`;

const requestApproval = vi.mocked(requestDemoApproval);
const onStatus = vi.fn();
const service = DemoWalletService.getInstance();

const swapParams = (overrides: Partial<SwapParams> = {}): SwapParams =>
  ({
    fromChainId: 1,
    toChainId: 1,
    swapFromContractAddress: "native",
    swapToContractAddress: USDC,
    swapFromAmount: "1",
    autoMaxSlippage: true,
    ...overrides,
  }) as SwapParams;

const sendParams = (overrides: Partial<SendTokenParams> = {}): SendTokenParams =>
  ({
    chainId: 1,
    tokenAddress: USDC,
    amount: "100",
    recipientAddress: "0x1111111111111111111111111111111111111111",
    ...overrides,
  }) as SendTokenParams;

const requestedActions = () => requestApproval.mock.calls.map(([request]) => request.action);

beforeEach(() => {
  vi.clearAllMocks();
  updateDemoState(() => createDemoState(Date.now()));
  requestApproval.mockResolvedValue(true);
  service.setStatusCallback(onStatus);
});

describe("DemoWalletService.executeSwap", () => {
  it("submits a native swap after one approval and takes the sold balance", async () => {
    const result = await service.executeSwap(swapParams());

    expect(result).toMatchObject({ success: true, orderHash: null });
    expect(requestedActions()).toEqual(["swap"]);
    expect(Number(getDemoState().balances[ETH_KEY])).toBeLessThan(1.4815);
    expect(getDemoState().swaps[result.swapIntentId!].settled).toBe(false);
    expect(onStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: SwapStatus.SUCCESS })
    );
  });

  it("asks to approve an ERC-20 token the first time only", async () => {
    const sellUsdc = swapParams({
      swapFromContractAddress: USDC,
      swapToContractAddress: "native",
      swapFromAmount: "100",
    });

    await service.executeSwap(sellUsdc);
    await service.executeSwap(sellUsdc);

    expect(requestedActions()).toEqual(["approveToken", "swap", "swap"]);
    expect(getDemoState().balances[USDC_KEY]).toBe("4050.75");
  });

  it("does not charge a network cost for cross-chain swaps", async () => {
    const result = await service.executeSwap(
      swapParams({ toChainId: 42161, swapToContractAddress: "native" })
    );

    expect(result.orderHash).toBe(result.externalId);
    expect(getDemoState().balances[ETH_KEY]).toBe("1.4815");
  });

  it("changes nothing when the visitor rejects the swap", async () => {
    requestApproval.mockResolvedValue(false);

    expect(await service.executeSwap(swapParams())).toEqual({
      success: false,
      uncaughtError: true,
    });
    expect(getDemoState().balances[ETH_KEY]).toBe("2.4815");
    expect(getDemoState().swaps).toEqual({});
    expect(onStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: SwapStatus.ERROR,
        message: "SwapConfirmation.messages.rejected.byUser",
      })
    );
  });

  it("stops when the visitor rejects the token approval", async () => {
    requestApproval.mockResolvedValue(false);

    await service.executeSwap(
      swapParams({
        swapFromContractAddress: USDC,
        swapToContractAddress: "native",
        swapFromAmount: "100",
      })
    );

    expect(requestedActions()).toEqual(["approveToken"]);
    expect(getDemoState().approvedTokens).toEqual([]);
  });

  it("reports insufficient funds without taking anything", async () => {
    const result = await service.executeSwap(swapParams({ swapFromAmount: "5" }));

    expect(result).toEqual({ success: false, insufficientFunds: true });
    expect(getDemoState().balances[ETH_KEY]).toBe("2.4815");
  });

  it("passes on a quote failure without asking for approval", async () => {
    expect(await service.executeSwap(swapParams({ swapFromAmount: "0.000001" }))).toEqual({
      success: false,
      smallAmount: true,
    });
    expect(requestApproval).not.toHaveBeenCalled();
  });
});

describe("DemoWalletService.sendToken", () => {
  it("takes the sent balance once approved", async () => {
    const onSubmitted = vi.fn();
    const hash = await service.sendToken(sendParams({ onSubmitted }));

    expect(hash).toMatch(/^0x[0-9a-f]{64}$/);
    expect(onSubmitted).toHaveBeenCalledTimes(1);
    expect(getDemoState().balances[USDC_KEY]).toBe("4150.75");
  });

  it("fails without changes when rejected", async () => {
    requestApproval.mockResolvedValue(false);

    await expect(service.sendToken(sendParams())).rejects.toThrow("rejected");
    expect(toastError).toHaveBeenCalledWith("transactionRejected");
    expect(getDemoState().balances[USDC_KEY]).toBe("4250.75");
  });

  it("fails before asking for approval when the balance is too low", async () => {
    await expect(service.sendToken(sendParams({ amount: "999999" }))).rejects.toThrow(
      "Insufficient"
    );
    expect(requestApproval).not.toHaveBeenCalled();
  });
});
