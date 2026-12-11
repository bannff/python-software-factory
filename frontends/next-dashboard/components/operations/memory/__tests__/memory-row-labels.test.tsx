import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import MemoryRow from "../memory-row";
import type { MemoryRecord } from "../memory-types";

const memory: MemoryRecord = {
  id: "m1", userId: "u", content: "Prefers short answers", memoryType: "short_term",
  category: "custom", metadata: {}, relevanceScore: 0, createdAt: "", updatedAt: null, expiresAt: null,
};

describe("MemoryRow labels", () => {
  it("names the type like the filter does and hides the placeholder category", () => {
    render(<MemoryRow memory={memory} remove={vi.fn()} />);
    expect(screen.getByText("Short-term")).toBeTruthy();
    expect(screen.queryByText("custom")).toBeNull();
  });

  it("keeps a real category", () => {
    render(<MemoryRow memory={{ ...memory, category: "preference" }} remove={vi.fn()} />);
    expect(screen.getByText("preference")).toBeTruthy();
  });
});
