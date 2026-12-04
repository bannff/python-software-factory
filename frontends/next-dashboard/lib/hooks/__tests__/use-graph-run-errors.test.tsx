import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ callTool: vi.fn() }));
vi.mock("@/lib/api", () => ({ callTool: (...args: unknown[]) => mocks.callTool(...args) }));

import { useGraphData } from "../use-graph-data";

const wrap = (data: unknown) => ({ tool: "t", result: { ok: true, data } });

beforeEach(() => mocks.callTool.mockReset());

describe("opening a run that fails", () => {
  it("says so in plain words and clears the previous graph", async () => {
    mocks.callTool.mockImplementation((name: string) => name === "graph_find_entities"
      ? Promise.resolve(wrap({ entities: [{ id: "n1", type: "Finding", properties: { name: "x" } }] }))
      : name === "graph_get_run_topology" ? Promise.reject(new Error("tool_execution_failed")) : Promise.resolve(wrap({})));
    const { result } = renderHook(() => useGraphData());
    await act(() => result.current.loadTopology());
    expect(result.current.data.nodes).toHaveLength(1);
    await act(() => result.current.loadRunTopology("run-1"));
    expect(result.current.error).toBe("Couldn't open this run.");
    expect(result.current.data.nodes).toHaveLength(0);
  });

  it("names each recent run for its workflow", async () => {
    mocks.callTool.mockResolvedValue(wrap({ runs: [
      { run_id: "r1", status: "succeeded", started_at: "", workflow_id: "noop", workflow_type: "UI test noop" },
      { run_id: "r2", status: "running", started_at: "", workflow_id: "noop" },
    ] }));
    const { result } = renderHook(() => useGraphData());
    const runs = await result.current.listRecentRuns();
    expect(runs.map((run) => run.workflow)).toEqual(["UI test noop", "noop"]);
  });
});
