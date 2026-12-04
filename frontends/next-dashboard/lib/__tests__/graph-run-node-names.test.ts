import { describe, expect, it } from "vitest";
import { deriveGraphNodeDisplayName } from "../graph-node-display";

const run = { workflow_id: "ui-test-noop", workflow_type: "UI test noop", principal_id: "local-operator" };

describe("run and event nodes are named for what they are, not who started them", () => {
  it("names a run for its workflow", () => {
    expect(deriveGraphNodeDisplayName("workflow-run-1", "WorkflowRun", run)).toBe("UI test noop run");
    expect(deriveGraphNodeDisplayName("workflow-run-1", "WorkflowRun", { workflow_id: "ui-test-noop", principal_id: "p" })).toBe("ui-test-noop run");
  });

  it("names an event for what happened, in plain words", () => {
    expect(deriveGraphNodeDisplayName("e1", "WorkflowEvent", { ...run, event_type: "workflow.run_started" })).toBe("Run started");
    expect(deriveGraphNodeDisplayName("e2", "WorkflowEvent", { ...run, event_type: "workflow.step_transition", step: "start" })).toBe("Step transition · start");
  });

  it("still names other principal-only nodes for the principal", () => {
    expect(deriveGraphNodeDisplayName("u", "User", { principal_id: "p7" })).toBe("user:p7");
  });
});
