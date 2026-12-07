import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ callTool: vi.fn() }));
vi.mock("@/lib/api", () => ({ callTool: (...args: unknown[]) => mocks.callTool(...args) }));

import { useGraphData } from "../use-graph-data";

beforeEach(() => mocks.callTool.mockReset());

describe("graph load failures", () => {
  it("never shows a machine code when the graph store is down", async () => {
    mocks.callTool.mockImplementation((name: string) => name === "graph_find_entities" ? Promise.reject(new Error("tool_execution_failed")) : Promise.resolve({ tool: "t", result: { ok: true, data: {} } }));
    const { result } = renderHook(() => useGraphData());
    await act(() => result.current.loadTopology());
    expect(result.current.error).toBe("Couldn't load the graph. Try again in a moment.");
  });

  it("keeps a server reason a person can read", async () => {
    mocks.callTool.mockImplementation((name: string) => name === "graph_find_entities" ? Promise.reject(new Error("Graph is read-only")) : Promise.resolve({ tool: "t", result: { ok: true, data: {} } }));
    const { result } = renderHook(() => useGraphData());
    await act(() => result.current.loadTopology());
    expect(result.current.error).toBe("Graph is read-only");
  });
});
