import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const workbench = { activeView: "findings", focusRun: vi.fn(), switchView: vi.fn() };
vi.mock("@/lib/workbench-context", () => ({ useOptionalWorkbenchContext: () => workbench }));

import { RunLinks } from "../run-links";

beforeEach(() => { workbench.activeView = "findings"; workbench.focusRun.mockClear(); workbench.switchView.mockClear(); });

describe("RunLinks", () => {
  it.each([["Timeline", "timeline-v2"], ["Graph", "graph"], ["Evals", "evals"], ["Metrics", "metrics"]])(
    "opens the run in %s", (label, view) => {
      render(<RunLinks runId="run-7" />);
      fireEvent.click(screen.getByRole("button", { name: `Open run in ${label}` }));
      expect(workbench.focusRun).toHaveBeenCalledWith("run-7");
      expect(workbench.switchView).toHaveBeenCalledWith(view);
    });

  it("leaves out the page you are already on", () => {
    render(<RunLinks runId="run-7" />);
    expect(screen.queryByRole("button", { name: "Open run in Findings" })).toBeNull();
    workbench.activeView = "evals";
    render(<RunLinks runId="run-8" />);
    expect(screen.getByRole("button", { name: "Open run in Findings" })).toBeTruthy();
  });

  it("renders nothing without a run", () => {
    const { container } = render(<RunLinks />);
    expect(container.firstChild).toBeNull();
  });
});
