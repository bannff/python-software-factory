import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ callTool: vi.fn() }));
vi.mock("@/lib/api", () => ({ callTool: (...args: unknown[]) => mocks.callTool(...args) }));

import MemoryView from "../memory-view";

const wrap = (data: unknown) => ({ tool: "t", result: { ok: true, data } });
const fact = {
  id: "mem_1", user_id: "u", content: "Prefers dark mode", memory_type: "long_term",
  category: "preference", metadata: {}, relevance_score: 1,
  created_at: "2026-09-13T00:00:00Z", updated_at: null, expires_at: null,
};

function serve(status: () => Promise<unknown>) {
  mocks.callTool.mockImplementation((name: string) => {
    if (name === "memory_list") return Promise.resolve(wrap({ user_id: "u", memories: [fact], count: 1 }));
    if (name === "memory_get_embedding_status") return status();
    return Promise.resolve(wrap({}));
  });
}
const status = (supportsUpdate?: boolean) => () => Promise.resolve(wrap({
  backend: "Neo4jStore", is_graph_backend: true, embedder_configured: true, is_semantic: true,
  load_error: null, model_path: "", dimensions: 0, change_hint: "",
  ...(supportsUpdate === undefined ? {} : { supports_update: supportsUpdate }),
}));

beforeEach(() => mocks.callTool.mockReset());

describe("Memory Edit follows the backend's supports_update", () => {
  it("offers Edit when the backend can update", async () => {
    serve(status(true));
    render(<MemoryView />);
    expect(await screen.findByRole("button", { name: "Edit memory mem_1" })).toBeTruthy();
  });

  it.each([
    ["cannot update", status(false)],
    ["does not say", status()],
    ["status fails", () => Promise.reject(new Error("down"))],
  ])("hides Edit when the backend %s, keeping the other actions", async (_label, result) => {
    serve(result);
    render(<MemoryView />);
    await screen.findByRole("button", { name: "Delete memory mem_1" });
    await waitFor(() => expect(mocks.callTool).toHaveBeenCalledWith("memory_get_embedding_status", {}));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole("button", { name: "Edit memory mem_1" })).toBeNull();
  });
});

describe("Recall and history follow the backend's support flags", () => {
  const flags = (recall: boolean, history: boolean) => () => Promise.resolve(wrap({
    supports_recall_path: recall, supports_history: history,
  }));
  const recall = { name: "Inspect recall for memory mem_1" };
  const past = { name: "View history for memory mem_1" };

  it("offers each button only when its flag is true", async () => {
    serve(flags(true, false));
    render(<MemoryView />);
    expect(await screen.findByRole("button", recall)).toBeTruthy();
    expect(screen.queryByRole("button", past)).toBeNull();
  });

  it("offers neither when the backend supports neither", async () => {
    serve(flags(false, false));
    render(<MemoryView />);
    await screen.findByRole("button", { name: "Delete memory mem_1" });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole("button", recall)).toBeNull();
    expect(screen.queryByRole("button", past)).toBeNull();
  });
});
