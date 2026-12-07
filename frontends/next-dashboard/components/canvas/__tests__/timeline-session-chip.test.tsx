import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TimelineBubbleRow } from "../timeline-bubble-row";
import type { TimelineEntry } from "@/lib/types";

const entry: TimelineEntry = {
  id: "t", type: "tool_call", title: "reason", status: "completed", timestamp: 1,
  detail: "agent", session_id: "session-1f2e3d4c-aaaa-bbbb-cccc-000000000000",
};

describe("Timeline session chip", () => {
  it("shows the distinguishing part of the id, not the shared prefix", () => {
    render(<TimelineBubbleRow entry={entry} />);
    expect(screen.getByText("1f2e3d4c")).toBeTruthy();
    expect(screen.queryByText("session-")).toBeNull();
  });
});
