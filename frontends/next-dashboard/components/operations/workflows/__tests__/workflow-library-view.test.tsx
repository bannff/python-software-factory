import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ callTool: vi.fn(), listTools: vi.fn() }));
vi.mock("@/lib/api", () => ({
  callTool: (...args: unknown[]) => mocks.callTool(...args),
  listTools: (...args: unknown[]) => mocks.listTools(...args),
}));

import WorkflowLibraryView from "../workflow-library-view";

const wrap = (data: unknown) => ({ tool: "t", result: { ok: true, data } });
const def1 = { id: "daily-digest", name: "Daily digest", version: 1, tags: ["scheduled"] };
const run1 = { run_id: "run_1", workflow_id: "daily-digest", status: "running", started_at: "2026-09-15T00:00:00Z", updated_at: "2026-09-15T00:00:00Z" };

type Handlers = Record<string, (args: unknown) => Promise<unknown>>;
function route(handlers: Handlers) {
  mocks.callTool.mockImplementation((name: string, args: unknown) =>
    (handlers[name] ?? (() => Promise.resolve(wrap({}))))(args),
  );
}

beforeEach(() => {
  mocks.callTool.mockReset();
  mocks.listTools.mockReset().mockResolvedValue({ tools: [], count: 0 });
});

describe("WorkflowLibraryView states", () => {
  it("shows a truthful loading state then the empty state", async () => {
    route({
      "workflow_get_workflow_registry": async () => wrap({ workflows: [] }),
      "workflow_list_runs": async () => wrap({ runs: [] }),
    });
    render(<WorkflowLibraryView />);
    expect(screen.getByText(/Loading workflow library/i)).toBeTruthy();
    await screen.findByText(/No workflows yet/i);
    expect(screen.getByText(/Workflow authoring is turned off/i)).toBeTruthy();
    expect(screen.queryByText(/Ask the assistant/i)).toBeNull();
    expect(screen.getByText(/No runs yet/i)).toBeTruthy();
  });

  it("invites adding a workflow from the empty state when authoring is enabled", async () => {
    route({
      "workflow_get_workflow_registry": async () => wrap({ workflows: [] }),
      "workflow_list_runs": async () => wrap({ runs: [] }),
      "workflow_authoring_get_status": async () => wrap({ enabled: true }),
    });
    render(<WorkflowLibraryView />);
    await screen.findByText(/No workflows yet/i);
    expect(screen.queryByText(/Ask the assistant/i)).toBeNull();
    expect(screen.queryByText(/authoring is turned off/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add a workflow" }));
    expect(screen.getByLabelText("Definition (YAML)")).toBeTruthy();
  });

  it("renders retry copy without a raw error and re-fetches", async () => {
    route({ "workflow_get_workflow_registry": async () => { throw new Error("boom"); } });
    render(<WorkflowLibraryView />);
    const alert = await screen.findByText(/Workflow library unavailable right now/i);
    expect(alert.parentElement?.textContent).not.toContain("boom");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() =>
      expect(mocks.callTool.mock.calls.filter((c) => c[0] === "workflow_get_workflow_registry").length).toBeGreaterThan(1),
    );
  });

  it("renders definitions and runs", async () => {
    route({
      "workflow_get_workflow_registry": async () => wrap({ workflows: [def1] }),
      "workflow_list_runs": async () => wrap({ runs: [run1] }),
    });
    render(<WorkflowLibraryView />);
    expect(await screen.findByText("Daily digest")).toBeTruthy();
    expect(screen.getAllByText("daily-digest").length).toBeGreaterThan(0);
    expect(screen.getByText("scheduled")).toBeTruthy();
    expect(screen.getByText("run_1")).toBeTruthy();
    expect(screen.getByText("running")).toBeTruthy();
  });

  it("hides authoring controls when the server does not report authoring enabled", async () => {
    route({
      "workflow_get_workflow_registry": async () => wrap({ workflows: [def1] }),
      "workflow_list_runs": async () => wrap({ runs: [] }),
    });
    render(<WorkflowLibraryView />);
    await screen.findByText("Daily digest");
    expect(screen.queryByRole("button", { name: "Add a new workflow definition" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete workflow definition daily-digest" })).toBeNull();
  });

  it("shows authoring controls and creates a definition when authoring is enabled", async () => {
    let created = false;
    route({
      "workflow_get_workflow_registry": async () => wrap({ workflows: created ? [def1] : [] }),
      "workflow_list_runs": async () => wrap({ runs: [] }),
      "workflow_authoring_get_status": async () => wrap({ enabled: true }),
      "workflow_authoring_upsert_workflow_definition": async (args) => {
        created = true;
        expect((args as { id: string }).id).toBe("daily-digest");
        return wrap({ ok: true, path: "/x/daily-digest.yaml" });
      },
    });
    render(<WorkflowLibraryView />);
    await screen.findByText(/No workflows yet/i);
    fireEvent.click(screen.getByRole("button", { name: "Add a new workflow definition" }));
    fireEvent.change(screen.getByLabelText("ID"), { target: { value: "daily-digest" } });
    fireEvent.change(screen.getByLabelText("Definition (YAML)"), { target: { value: "name: Daily digest\nsteps: []" } });
    fireEvent.click(screen.getByRole("button", { name: "Save definition" }));
    await waitFor(() => expect(mocks.callTool.mock.calls.some((c) => c[0] === "workflow_authoring_upsert_workflow_definition")).toBe(true));
    await screen.findByText("Daily digest");
  });

  it("starts a run from a saved definition", async () => {
    route({
      "workflow_get_workflow_registry": async () => wrap({ workflows: [def1] }),
      "workflow_list_runs": async () => wrap({ runs: [] }),
      "workflow_start_run": async (args) => {
        expect((args as { workflow_name_or_id: string }).workflow_name_or_id).toBe("daily-digest");
        return wrap({ run_id: "run_new", status: "pending" });
      },
    });
    render(<WorkflowLibraryView />);
    await screen.findByText("Daily digest");
    fireEvent.click(screen.getByRole("button", { name: "Run workflow daily-digest" }));
    await waitFor(() => expect(mocks.callTool.mock.calls.some((c) => c[0] === "workflow_start_run")).toBe(true));
  });

  it("cancels a running run", async () => {
    let cancelled = false;
    route({
      "workflow_get_workflow_registry": async () => wrap({ workflows: [] }),
      "workflow_list_runs": async () => wrap({ runs: cancelled ? [] : [run1] }),
      "workflow_cancel_run": async () => { cancelled = true; return wrap({ ok: true, status: "cancelled" }); },
    });
    render(<WorkflowLibraryView />);
    await screen.findByText("run_1");
    fireEvent.click(screen.getByRole("button", { name: "Cancel run run_1" }));
    await waitFor(() => expect(screen.queryByText("run_1")).toBeNull());
  });

  describe("action failures", () => {
    const reject = (reason: string) => async () => { throw new Error(reason); };

    it("says why a run could not start, on the row, and clears it on retry", async () => {
      let fail = true;
      route({
        "workflow_get_workflow_registry": async () => wrap({ workflows: [def1] }),
        "workflow_list_runs": async () => wrap({ runs: [] }),
        "workflow_start_run": async () => (fail ? reject("tool_execution_failed")() : wrap({ run_id: "r2", status: "pending" })),
      });
      render(<WorkflowLibraryView />);
      await screen.findByText("Daily digest");
      fireEvent.click(screen.getByRole("button", { name: "Run workflow daily-digest" }));
      const alert = await screen.findByRole("alert");
      expect(alert.textContent).toMatch(/couldn.t start/i);
      expect(alert.textContent).not.toContain("tool_execution_failed");
      expect(screen.getByRole("button", { name: "Run workflow daily-digest" })).toHaveProperty("disabled", false);
      fail = false;
      fireEvent.click(screen.getByRole("button", { name: "Run workflow daily-digest" }));
      await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    });

    it("says why a delete failed and keeps the definition listed", async () => {
      route({
        "workflow_get_workflow_registry": async () => wrap({ workflows: [def1] }),
        "workflow_list_runs": async () => wrap({ runs: [] }),
        "workflow_authoring_get_status": async () => wrap({ enabled: true }),
        "workflow_authoring_delete_workflow_definition": async () => ({ tool: "t", result: { ok: true, data: { ok: false } } }),
      });
      render(<WorkflowLibraryView />);
      await screen.findByText("Daily digest");
      fireEvent.click(screen.getByRole("button", { name: "Delete workflow definition daily-digest" }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm delete workflow definition daily-digest" }));
      expect((await screen.findByRole("alert")).textContent).toMatch(/delete/i);
      expect(screen.getByText("Daily digest")).toBeTruthy();
    });

    it.each([
      ["workflow_yaml_invalid", /YAML couldn.t be read/i],
      ["workflow_id_invalid", /letters, numbers/i],
      ["workflow_definition_invalid:steps.0.kind", /steps\.0\.kind/],
      ["tool_execution_failed", /Couldn.t save that definition\.$/],
    ])("explains a %s save failure in plain words", async (code, text) => {
      route({
        "workflow_get_workflow_registry": async () => wrap({ workflows: [] }),
        "workflow_list_runs": async () => wrap({ runs: [] }),
        "workflow_authoring_get_status": async () => wrap({ enabled: true }),
        "workflow_authoring_upsert_workflow_definition": reject(code),
      });
      render(<WorkflowLibraryView />);
      fireEvent.click(await screen.findByRole("button", { name: "Add a workflow" }));
      fireEvent.change(screen.getByLabelText("ID"), { target: { value: "x" } });
      fireEvent.change(screen.getByLabelText("Definition (YAML)"), { target: { value: "name: x" } });
      fireEvent.click(screen.getByRole("button", { name: "Save definition" }));
      const alert = await screen.findByRole("alert");
      expect(alert.textContent).toMatch(text);
      expect(alert.textContent).not.toMatch(/[a-z]+_[a-z_]+/);
    });

    it("says why a cancel failed and keeps the run listed", async () => {
      route({
        "workflow_get_workflow_registry": async () => wrap({ workflows: [] }),
        "workflow_list_runs": async () => wrap({ runs: [run1] }),
        "workflow_cancel_run": reject("no such run"),
      });
      render(<WorkflowLibraryView />);
      await screen.findByText("run_1");
      fireEvent.click(screen.getByRole("button", { name: "Cancel run run_1" }));
      expect((await screen.findByRole("alert")).textContent).toContain("no such run");
      expect(screen.getByText("run_1")).toBeTruthy();
    });
  });
});
