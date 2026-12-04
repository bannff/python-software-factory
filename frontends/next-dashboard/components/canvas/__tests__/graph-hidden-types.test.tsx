import { act, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useHiddenTypes } from "../use-hidden-types";
import { EmptyGraph } from "../graph-empty-state";

const BACKGROUND = ["Transaction", "Wallet", "Block", "CWECategory", "OCSFCategory", "OCSFEventClass", "Trace", "AgentCycle"];

describe("Graph default view shows platform activity", () => {
  it("starts with the ledger, security reference and trace scaffolding types hidden", () => {
    const { result } = renderHook(() => useHiddenTypes());
    expect([...result.current.hiddenTypes].sort()).toEqual([...BACKGROUND].sort());
  });

  it("hides the agent-trace scaffolding but keeps the runs, calls and evals that carry meaning", () => {
    const { result } = renderHook(() => useHiddenTypes());
    for (const type of ["AgentRun", "ChatTurn", "ModelCall", "ToolCall", "EvalRun", "ToolInvocation"]) {
      expect(result.current.hiddenTypes.has(type)).toBe(false);
    }
  });

  it("shows everything when a specific type is asked for, and hides the background again on a broad load", () => {
    const { result } = renderHook(() => useHiddenTypes());
    act(() => result.current.resetHidden("Wallet"));
    expect(result.current.hiddenTypes.size).toBe(0);
    act(() => result.current.resetHidden());
    expect(result.current.hiddenTypes.has("Wallet")).toBe(true);
  });

  it("lets a chip bring a hidden type back", () => {
    const { result } = renderHook(() => useHiddenTypes());
    act(() => result.current.toggleType("Transaction"));
    expect(result.current.hiddenTypes.has("Transaction")).toBe(false);
    act(() => result.current.toggleType("Run"));
    expect(result.current.hiddenTypes.has("Run")).toBe(true);
  });

  it("says plainly when only hidden types were loaded", () => {
    render(<EmptyGraph loading={false} hasLoaded focusedRunId={null} allHidden onReload={vi.fn()} />);
    expect(screen.getByText("No platform activity yet")).toBeTruthy();
    expect(screen.getByText(/turn them on above/i)).toBeTruthy();
  });
});
