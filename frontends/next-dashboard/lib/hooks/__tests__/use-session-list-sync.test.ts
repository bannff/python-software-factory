import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const callTool = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ callTool }));

import { archiveSession } from "@/components/operations/sessions/session-actions";
import { useSessionList } from "../use-session-list";

const row = {
  session_id: "s1", thread_id: "t1", title: "One", agent_id: "a", model: "m",
  updated_at: "2026-09-11T00:00:00Z", revision: 1,
};
const ok = (data: unknown) => ({ tool: "session", result: { schema_version: "v1", ok: true, data } });

describe("session lists stay in step", () => {
  it("reloads another mounted list, without a loading flash, after a change", async () => {
    let rows = [row];
    callTool.mockImplementation(async (tool: string) => {
      if (tool === "session_list") return ok({ sessions: rows });
      rows = [];
      return ok({ session: { ...row, revision: 2 } });
    });
    const seen: boolean[] = [];
    const { result } = renderHook(() => {
      const list = useSessionList(false);
      seen.push(list.loading);
      return list;
    });
    await waitFor(() => expect(result.current.sessions).toHaveLength(1));
    seen.length = 0;
    await act(async () => { await archiveSession("s1", 1); });
    await waitFor(() => expect(result.current.sessions).toHaveLength(0));
    expect(seen).not.toContain(true);
  });
});
