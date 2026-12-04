import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const graph = vi.hoisted(() => ({ nodes: [] as unknown[] }));
vi.mock("@/lib/hooks/use-graph-data", () => ({
  useGraphData: () => ({ data: { nodes: graph.nodes, links: [] }, loading: false, expandNode: vi.fn(), reset: vi.fn() }),
  colorForType: () => "#888",
}));
vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
vi.mock("next/dynamic", () => ({ default: () => () => <div data-testid="force-graph" /> }));

import { GraphDetailPanel } from "../graph-detail-panel";

describe("GraphDetailPanel with nothing to show", () => {
  beforeEach(() => { graph.nodes = []; });

  it("renders only the list, with no empty graph box", () => {
    render(<GraphDetailPanel entityId={null}><p>rows</p></GraphDetailPanel>);
    expect(screen.getByText("rows")).toBeTruthy();
    expect(screen.queryByText(/nodes ·/)).toBeNull();
    expect(screen.queryByText(/Select an item below/)).toBeNull();
  });

  it("shows the graph once there are nodes", () => {
    graph.nodes = [{ id: "n1", name: "n1", type: "GameSession" }];
    render(<GraphDetailPanel entityId={null}><p>rows</p></GraphDetailPanel>);
    expect(screen.getByTestId("force-graph")).toBeTruthy();
    expect(screen.getByText(/1 nodes · 0 edges/)).toBeTruthy();
  });
});
