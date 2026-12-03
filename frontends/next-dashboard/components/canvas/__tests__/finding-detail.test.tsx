import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Finding } from "@/lib/types";

vi.mock("@/lib/api", () => ({ callTool: vi.fn() }));
vi.mock("@/lib/workbench-context", () => ({ useOptionalWorkbenchContext: () => null }));

import { FindingDetail } from "../finding-detail";
import { findingMarkdown } from "../finding-markdown";

const finding: Finding = {
  id: "finding-c0d11097", severity: "low", title: "Stale cache header", resource: "unknown", type: "other",
  description: "Cache-Control is missing.", timestamp: 1, source: "graph", analysis_id: "analysis-7", analysis_target: "api",
};

describe("FindingDetail", () => {
  it("names the kind once and never shows the raw finding id", () => {
    render(<FindingDetail finding={finding} />);
    expect(screen.getAllByText("other")).toHaveLength(1);
    expect(screen.queryByText(/Type:/)).toBeNull();
    expect(screen.queryByText(/finding-c0d1/)).toBeNull();
    expect(screen.getByText("Cache-Control is missing.")).toBeTruthy();
  });

  it("copies the finding as Markdown", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.assign(navigator, { clipboard: { writeText } });
    render(<FindingDetail finding={finding} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy MD" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(findingMarkdown(finding)));
  });
});
