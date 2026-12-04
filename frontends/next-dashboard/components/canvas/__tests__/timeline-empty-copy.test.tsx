import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TimelineEmptyState } from "../timeline-view-v2-chrome";

describe("Timeline empty state", () => {
  it("says no agent or workflow activity when dashboard reads are hidden", () => {
    render(<TimelineEmptyState filter="all" historyAvailable readsHidden />);
    expect(screen.getByText("No agent or workflow activity yet.")).toBeTruthy();
  });

  it("keeps the plain message when nothing is hidden", () => {
    render(<TimelineEmptyState filter="all" historyAvailable />);
    expect(screen.getByText("No tool calls recorded yet.")).toBeTruthy();
  });

  it("names a focus in plain words", () => {
    render(<TimelineEmptyState filter="all" historyAvailable focusTitle="Slowest calls" />);
    expect(screen.getByText("Nothing matches Slowest calls right now.")).toBeTruthy();
  });
});
