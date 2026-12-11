import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SessionSummary } from "@/lib/hooks/use-session-list";
import { useSessionsViewDerived } from "../use-sessions-view-derived";

const row = (title: string, revision: number) => ({
  session_id: "s1", title, revision, tags: [], folder: "", unread: false, pinned_rank: null,
}) as unknown as SessionSummary;

describe("local session overrides", () => {
  it("give way to a newer server row", () => {
    const { result } = renderHook(() => useSessionsViewDerived(
      [row("renamed elsewhere", 3)], { s1: row("my rename", 2) }, "", "all", null,
    ));
    expect(result.current.merged[0].title).toBe("renamed elsewhere");
  });
});
