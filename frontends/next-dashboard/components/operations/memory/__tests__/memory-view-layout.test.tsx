import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const fact = {
  id: "mem_1", user_id: "u", content: "Prefers dark mode", memory_type: "long_term",
  category: "preference", metadata: {}, relevance_score: 1,
  created_at: "2026-09-13T00:00:00Z", updated_at: null, expires_at: null,
};
const wrap = (data: unknown) => ({ tool: "t", result: { ok: true, data } });
vi.mock("@/lib/api", () => ({
  callTool: async (name: string) => {
    if (name === "memory_list") return wrap({ user_id: "u", memories: [fact], count: 1 });
    if (name === "memory_stats") return wrap({ total_memories: 1, by_type: { long_term: 1 }, by_category: {} });
    if (name === "memory_get_embedding_status") return wrap({
      backend: "neo4j", is_graph_backend: true, embedder_configured: true, is_semantic: true,
      load_error: null, model_path: "ollama/nomic-embed-text", dimensions: 768, change_hint: "",
    });
    return wrap({});
  },
}));

import MemoryView from "../memory-view";

const precedes = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("MemoryView layout", () => {
  it("puts search and the memories before the embeddings and backup cards", async () => {
    render(<MemoryView />);
    const memory = await screen.findByText("Prefers dark mode");
    const search = screen.getByLabelText("Search memory");
    const embeddings = await screen.findByRole("heading", { name: "Embeddings" });
    const backup = screen.getByText("Backup");
    expect(precedes(search, memory)).toBe(true);
    expect(precedes(memory, embeddings)).toBe(true);
    expect(precedes(memory, backup)).toBe(true);
  });
});
