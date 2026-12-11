import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const workbench = { activeView: "capabilities", focusRun: vi.fn(), switchView: vi.fn() };
vi.mock("@/lib/workbench-context", () => ({ useOptionalWorkbenchContext: () => workbench }));
vi.mock("@/lib/api", () => ({ callTool: vi.fn(() => new Promise(() => {})) }));

import { formatWhen } from "@/lib/format-when";
import { WorkflowRunRow } from "../workflow-run-row";
import type { WorkflowRun } from "../workflow-library-types";

const RUN_ID = "c8d807ab-703b-40d4-8144-f9abfb0e239c";
const run = (status: string): WorkflowRun => ({
  runId: RUN_ID, workflowId: "daily-digest", status, startedAt: "2026-12-03T00:00:00Z", updatedAt: "2026-12-03T00:00:00Z",
});
const row = (status = "succeeded", onCancel = vi.fn()) =>
  render(<ul><WorkflowRunRow run={run(status)} busy={false} failure={null} onCancel={onCancel} /></ul>);

beforeEach(() => { workbench.focusRun.mockReset(); workbench.switchView.mockReset(); });

describe("WorkflowRunRow", () => {
  it("leads with the workflow and status, and shortens the run id with the full id on hover", () => {
    row();
    expect(screen.getByText("daily-digest")).toBeTruthy();
    expect(screen.getByText("succeeded")).toBeTruthy();
    const short = screen.getByText("c8d807ab");
    expect(short.getAttribute("title")).toBe(RUN_ID);
    expect(screen.queryByText(RUN_ID)).toBeNull();
  });

  it("says when the run started without being expanded", () => {
    row();
    expect(screen.getByText(formatWhen("2026-12-03T00:00:00Z"))).toBeTruthy();
  });

  it("uses icon buttons for details and cancel, keeping their names", () => {
    const onCancel = vi.fn();
    row("running", onCancel);
    const details = screen.getByRole("button", { name: `Show details for run ${RUN_ID}` });
    const cancel = screen.getByRole("button", { name: `Cancel run ${RUN_ID}` });
    expect(details.textContent).toBe("");
    expect(cancel.textContent).toBe("");
    fireEvent.click(cancel);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("links the expanded run to the pages that know it", () => {
    row();
    expect(screen.queryByRole("button", { name: "Open run in Timeline" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: `Show details for run ${RUN_ID}` }));
    fireEvent.click(screen.getByRole("button", { name: "Open run in Timeline" }));
    expect(workbench.focusRun).toHaveBeenCalledWith(RUN_ID);
    expect(workbench.switchView).toHaveBeenCalledWith("timeline-v2");
    expect(screen.getByRole("button", { name: `Hide details for run ${RUN_ID}` }).getAttribute("aria-expanded")).toBe("true");
  });
});
