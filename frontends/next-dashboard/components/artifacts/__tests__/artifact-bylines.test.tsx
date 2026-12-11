import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ArtifactHistory } from "../artifact-history";
import { commentAuthor } from "../artifact-labels";
import type { ArtifactVersion } from "../artifact-types";

const version = (over: Partial<ArtifactVersion>) =>
  ({ version: 1, event_type: "created", actor_kind: "human", created_at: "", ...over }) as ArtifactVersion;

describe("Artifact bylines", () => {
  it("reads as words in version history", () => {
    render(<ArtifactHistory loading={false} reverting={null} currentVersion={2} onRevert={vi.fn()}
      versions={[version({ version: 2, event_type: "reverted", actor_kind: "agent" }), version({})]} />);
    expect(screen.getByText("Restored by an agent")).toBeTruthy();
    expect(screen.getByText("Created by you")).toBeTruthy();
    expect(screen.queryByText(/by human/)).toBeNull();
  });

  it("names comment authors", () => {
    expect([commentAuthor("human"), commentAuthor("agent")]).toEqual(["You", "Agent"]);
  });
});
