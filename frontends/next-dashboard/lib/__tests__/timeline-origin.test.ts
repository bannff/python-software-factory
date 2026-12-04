import { describe, expect, it } from "vitest";
import { hideDirectReads, parseOrigin } from "@/lib/timeline-origin";
import { mapLiveStreamEvent } from "@/lib/live-tool-events";
import { mapTimelineHistoryRows } from "@/lib/timeline-history";
import type { TimelineEntry } from "@/lib/types";

const entry = (id: string, origin?: TimelineEntry["origin"]): TimelineEntry =>
  ({ id, type: "tool_call", title: id, status: "completed", timestamp: 1, origin });

describe("timeline origin", () => {
  it("accepts only the known origins", () => {
    expect(parseOrigin("direct")).toBe("direct");
    expect(parseOrigin("agent")).toBe("agent");
    expect(parseOrigin("workflow")).toBe("workflow");
    expect(parseOrigin("dashboard")).toBeUndefined();
    expect(parseOrigin(undefined)).toBeUndefined();
  });

  it("carries origin from live tool events, live activity events and history rows", () => {
    const live = mapLiveStreamEvent({ brick: "graph", tool: "graph_find_entities", success: true, latency_ms: 1, ts: 1, origin: "direct" }, "a");
    const activity = mapLiveStreamEvent({ event_type: "swarm.node_start", source: "agent", payload: { origin: "agent" }, ts: 1 }, "b");
    const [row] = mapTimelineHistoryRows([{ tool_name: "x", brick: "y", success: true, origin: "workflow" }]);
    expect([live.origin, activity.origin, row.origin]).toEqual(["direct", "agent", "workflow"]);
  });

  it("hides only direct reads; rows without an origin stay visible", () => {
    const rows = [entry("d", "direct"), entry("a", "agent"), entry("w", "workflow"), entry("old")];
    expect(hideDirectReads(rows).map((r) => r.id)).toEqual(["a", "w", "old"]);
  });
});
