import { describe, it, expect } from "vitest";

import confirmedSwapReducer, {
  initialState as confirmedInitial,
  setLoading,
  setDefaultState,
  setError,
  setSuccess,
  setRequested,
} from "@/redux/features/confirmedSwapSlice";
import tradeChainReducer, { setChain } from "@/redux/features/tradeChainSlice";

describe("confirmedSwapSlice", () => {
  it("setLoading -> loading, clears message", () => {
    const s = confirmedSwapReducer({ ...confirmedInitial, message: "old" }, setLoading());
    expect(s.state).toBe("loading");
    expect(s.message).toBe("");
  });

  it("setSuccess -> success, clears message", () => {
    const s = confirmedSwapReducer(
      { ...confirmedInitial, state: "loading", message: "x" },
      setSuccess()
    );
    expect(s.state).toBe("success");
    expect(s.message).toBe("");
  });

  it("setError -> error with the given message, or empty when omitted", () => {
    expect(confirmedSwapReducer(confirmedInitial, setError("boom")).message).toBe("boom");
    const s = confirmedSwapReducer(confirmedInitial, setError(undefined));
    expect(s.state).toBe("error");
    expect(s.message).toBe("");
  });

  it("setRequested -> requested with the given message, or empty when omitted", () => {
    expect(confirmedSwapReducer(confirmedInitial, setRequested("pending")).message).toBe("pending");
    expect(confirmedSwapReducer(confirmedInitial, setRequested(undefined)).message).toBe("");
    expect(confirmedSwapReducer(confirmedInitial, setRequested("x")).state).toBe("requested");
  });

  it("setDefaultState resets state and message", () => {
    const dirty = { state: "error" as const, message: "err" };
    const s = confirmedSwapReducer(dirty, setDefaultState());
    expect(s).toEqual({ state: null, message: "" });
  });
});

describe("tradeChainSlice", () => {
  it("defaults to all-networks and updates on setChain", () => {
    const initial = tradeChainReducer(undefined, { type: "@@INIT" });
    expect(initial.chainLocalId).toBe("all-networks");
    expect(tradeChainReducer(initial, setChain({ chainLocalId: "ethereum" })).chainLocalId).toBe(
      "ethereum"
    );
  });
});
