import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RunsSelector } from "../runs-selector";

const runId = "7721ebaf-871d-4737-941b-29ffbec00512";
const listRecentRuns = vi.fn(async () => [
  { run_id: runId, status: "succeeded", started_at: "2026-12-04T00:34:11Z", workflow: "UI test noop" },
]);

describe("run selector names runs by workflow", () => {
  it("lists the workflow name, keeping the run id as a tooltip", async () => {
    render(<RunsSelector listRecentRuns={listRecentRuns} focusedRunId={null} onFocusRun={vi.fn()} onClear={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Select a workflow run" }));
    const row = await screen.findByTitle(runId);
    expect(row.textContent).toContain("UI test noop");
    expect(row.textContent).not.toContain(runId);
  });

  it("shows the focused run's workflow on the trigger, or a short id before the list loads", async () => {
    const { rerender } = render(<RunsSelector listRecentRuns={listRecentRuns} focusedRunId={runId} onFocusRun={vi.fn()} onClear={vi.fn()} />);
    const trigger = screen.getByRole("button", { name: "Select a workflow run" });
    expect(trigger.textContent).toContain("Run 7721ebaf");
    expect(trigger.textContent).not.toContain(runId);
    fireEvent.click(trigger);
    await screen.findByTitle(runId);
    rerender(<RunsSelector listRecentRuns={listRecentRuns} focusedRunId={runId} onFocusRun={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Select a workflow run" }).textContent).toContain("UI test noop");
  });
});
