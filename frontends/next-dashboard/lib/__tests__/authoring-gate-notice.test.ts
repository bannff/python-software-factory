import { describe, expect, it } from "vitest";
import { authoringGateNotice } from "@/lib/authoring-capabilities";

describe("authoringGateNotice", () => {
  it("names the variable to set and the folder in plain words", () => {
    const text = authoringGateNotice("steering", "create");
    expect(text).toContain("FACTORY_AGENT_AUTHORING_STEERING=create");
    expect(text).toContain("stored in the project's steering folder");
  });

  it("never prints a local path", () => {
    for (const surface of ["config", "skills", "steering", "agent_templates"] as const) {
      expect(authoringGateNotice(surface, "create")).not.toMatch(/\/Users\/|\/home\/|[A-Z]:\\/);
    }
  });
});
