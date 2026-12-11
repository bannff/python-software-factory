import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { WildcardRender } from "@/lib/copilotkit/tool-renderers";

const envelope = (data: unknown) => ({ schema_version: "v1", ok: true, data });

function show(name: string, parsed: unknown) {
  return render(<WildcardRender name={name} status="complete" parameters={{}} parsed={parsed} />);
}

describe("generic tool card copy", () => {
  it("titles the card in plain words, not with the tool id", () => {
    show("agent_list_crews", envelope({ crews: [] }));
    expect(screen.getByText("Agent List Crews")).toBeTruthy();
    expect(screen.queryByText("agent_list_crews")).toBeNull();
  });

  it("previews the unwrapped result, not the response envelope", () => {
    show("agent_list_crews", envelope({ crews: [{ id: "a" }, { id: "b" }] }));
    expect(screen.queryByText(/schema_version/)).toBeNull();
    expect(screen.getByText(/crews: \[2\]/)).toBeTruthy();
  });

  it("previews a failure with the server's own message", () => {
    show("agent_get_crew", { schema_version: "v1", ok: false, error: { message: "Crew not found" } });
    expect(screen.getByText("Crew not found")).toBeTruthy();
  });
});
