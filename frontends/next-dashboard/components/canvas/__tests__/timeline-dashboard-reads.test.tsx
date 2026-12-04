import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const now = Date.now();
const row = (id: string, origin?: string) => ({ id, type: "tool_call", title: id, status: "completed", timestamp: now, origin });

vi.mock("@/lib/hooks/use-live-tool-stream", () => ({
  useLiveToolStream: () => ({ entries: [row("ui_read", "direct"), row("agent_call", "agent"), row("legacy_row")], connected: true }),
}));
vi.mock("@/lib/hooks/use-timeline-data", () => ({ useTimelineData: () => ({ entries: [], loading: false, available: true }) }));
vi.mock("@/lib/hooks/use-timeline-focus", () => ({ useTimelineFocus: () => ({ selection: null, clearSelection: vi.fn() }) }));
vi.mock("@/lib/workbench-context", () => ({ useWorkbenchContext: () => ({ focusedRunId: null, focusRun: vi.fn(), clearRunFocus: vi.fn() }) }));

import { TimelineViewV2Live } from "../timeline-view-v2-live";

describe("Timeline hides the dashboard's own reads", () => {
  it("hides direct reads by default, says how many, and shows them on request", () => {
    render(<TimelineViewV2Live />);
    expect(screen.queryByText("ui_read")).toBeNull();
    expect(screen.getByText("agent_call")).toBeTruthy();
    expect(screen.getByText("legacy_row")).toBeTruthy();
    expect(screen.getByText("1 dashboard read hidden")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show dashboard reads" }));
    expect(screen.getByText("ui_read")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Hide dashboard reads" })).toBeTruthy();
  });
});
