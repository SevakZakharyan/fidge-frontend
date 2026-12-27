import { describe, it, expect } from "vitest";

import { normalizeSwapStatus, adaptSwapStatusResponse } from "../swap-status-adapter";

describe("normalizeSwapStatus", () => {
  it("passes through the canonical statuses", () => {
    for (const s of ["pending", "completed", "failed", "expired", "refunded"]) {
      expect(normalizeSwapStatus(s)).toBe(s);
    }
  });

  it("folds provider synonyms onto the enum", () => {
    expect(normalizeSwapStatus("success")).toBe("completed");
    expect(normalizeSwapStatus("FILLED")).toBe("completed");
    expect(normalizeSwapStatus("executed")).toBe("completed");
    expect(normalizeSwapStatus("settled")).toBe("completed");
    expect(normalizeSwapStatus("cancelled")).toBe("failed");
    expect(normalizeSwapStatus("canceled")).toBe("failed");
    expect(normalizeSwapStatus("refund")).toBe("refunded");
  });

  it("treats unknown / non-string as pending (never invents a terminal state)", () => {
    expect(normalizeSwapStatus("weird-new-status")).toBe("pending");
    expect(normalizeSwapStatus("")).toBe("pending");
    expect(normalizeSwapStatus(undefined)).toBe("pending");
    expect(normalizeSwapStatus(null)).toBe("pending");
    expect(normalizeSwapStatus(42)).toBe("pending");
  });

  it("never emits the client-only `unknown` terminal state (that is the timeout guard, not the backend)", () => {
    // Even if the backend literally sent "unknown", it must read as pending, not terminal.
    expect(normalizeSwapStatus("unknown")).toBe("pending");
  });
});

describe("adaptSwapStatusResponse", () => {
  it("parses the { statuses: [...] } contract shape", () => {
    const updates = adaptSwapStatusResponse({
      statuses: [
        {
          swapIntentId: "a",
          status: "completed",
          externalId: "0x1",
          fillTxHash: "0x2",
          orderStatus: "executed",
          refundReason: null,
        },
        { swapIntentId: "b", status: "pending" },
      ],
    });

    expect(updates).toEqual([
      {
        swapIntentId: "a",
        status: "completed",
        externalId: "0x1",
        fillTxHash: "0x2",
        orderStatus: "executed",
        refundReason: undefined,
      },
      {
        swapIntentId: "b",
        status: "pending",
        externalId: undefined,
        fillTxHash: undefined,
        orderStatus: undefined,
        refundReason: undefined,
      },
    ]);
  });

  it("accepts a bare array body too", () => {
    expect(adaptSwapStatusResponse([{ swapIntentId: "a", status: "failed" }])).toHaveLength(1);
  });

  it("skips entries without a usable swapIntentId", () => {
    const updates = adaptSwapStatusResponse({
      statuses: [
        { status: "completed" },
        { swapIntentId: "", status: "completed" },
        { swapIntentId: "ok", status: "completed" },
      ],
    });
    expect(updates.map((u) => u.swapIntentId)).toEqual(["ok"]);
  });

  it("degrades to [] on malformed / missing payloads (never throws)", () => {
    expect(adaptSwapStatusResponse(null)).toEqual([]);
    expect(adaptSwapStatusResponse(undefined)).toEqual([]);
    expect(adaptSwapStatusResponse("nope")).toEqual([]);
    expect(adaptSwapStatusResponse({})).toEqual([]);
    expect(adaptSwapStatusResponse({ statuses: "not-an-array" })).toEqual([]);
    expect(adaptSwapStatusResponse({ statuses: [null, 1, "x"] })).toEqual([]);
  });
});

// ── Gap-fill: assert the FULL backend contract maps every documented status end-to-end ──
describe("adaptSwapStatusResponse — every backend status maps correctly", () => {
  it("maps pending / completed / failed / expired / refunded through the response shape", () => {
    const updates = adaptSwapStatusResponse({
      statuses: [
        { swapIntentId: "p", status: "pending" },
        { swapIntentId: "c", status: "completed" },
        { swapIntentId: "f", status: "failed" },
        { swapIntentId: "e", status: "expired" },
        { swapIntentId: "r", status: "refunded" },
      ],
    });

    expect(updates.map((u) => [u.swapIntentId, u.status])).toEqual([
      ["p", "pending"],
      ["c", "completed"],
      ["f", "failed"],
      ["e", "expired"],
      ["r", "refunded"],
    ]);
  });

  it('a literal "unknown" from the backend maps to pending (adapter NEVER emits the client-only unknown)', () => {
    const updates = adaptSwapStatusResponse({
      statuses: [{ swapIntentId: "u", status: "unknown" }],
    });
    expect(updates).toEqual([
      {
        swapIntentId: "u",
        status: "pending",
        externalId: undefined,
        fillTxHash: undefined,
        orderStatus: undefined,
        refundReason: undefined,
      },
    ]);
    // Belt-and-suspenders: no entry the adapter produces is ever `unknown`.
    expect(updates.every((u) => u.status !== "unknown")).toBe(true);
  });

  it("surfaces refundReason + orderStatus for a refunded entry (detail-panel fields)", () => {
    const [u] = adaptSwapStatusResponse({
      statuses: [
        {
          swapIntentId: "r",
          status: "refunded",
          refundReason: "deadline-passed",
          orderStatus: "RefundedToMaker",
        },
      ],
    });
    expect(u).toMatchObject({
      status: "refunded",
      refundReason: "deadline-passed",
      orderStatus: "RefundedToMaker",
    });
  });

  it("is case- and whitespace-insensitive on the raw status", () => {
    const updates = adaptSwapStatusResponse({
      statuses: [
        { swapIntentId: "a", status: "  COMPLETED  " },
        { swapIntentId: "b", status: "Refund" },
        { swapIntentId: "c", status: "CANCELLED" },
      ],
    });
    expect(updates.map((u) => u.status)).toEqual(["completed", "refunded", "failed"]);
  });
});
