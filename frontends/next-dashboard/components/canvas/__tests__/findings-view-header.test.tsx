import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Finding } from "@/lib/types";

const finding = (id: string, severity: Finding["severity"]): Finding => ({
  id, severity, title: `${severity} finding`, resource: "unknown", type: "eval", description: "", timestamp: 1, source: "graph",
});
const findings = [finding("a", "high"), finding("b", "low"), finding("c", "low")];
vi.mock("@/lib/hooks/use-findings", () => ({
  useFindingsLoad: () => ({ findings, error: null }),
  notifyFindingsChanged: vi.fn(),
}));
vi.mock("@/lib/workbench-context", () => ({
  useWorkbenchContext: () => ({ focusedRunId: null, clearRunFocus: vi.fn() }),
  useOptionalWorkbenchContext: () => null,
}));
vi.mock("@/lib/copilotkit/a2ui-canvas-slots", () => ({ usePaintedComponents: () => [] }));

import FindingsView from "../findings-view";

describe("FindingsView header", () => {
  it("offers one filter per severity present, not a second copy in the bar", () => {
    render(<FindingsView steps={[]} toolCalls={[]} agentState={{}} />);
    expect(screen.getAllByRole("button", { name: "1 high" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "2 low" })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /^\d+$/ })).toBeNull();
  });

  it("filters the list from a severity pill and clears on a second click", () => {
    render(<FindingsView steps={[]} toolCalls={[]} agentState={{}} />);
    const pill = screen.getByRole("button", { name: "2 low" });
    fireEvent.click(pill);
    expect(pill.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByText("high finding")).toBeNull();
    expect(screen.getAllByText("low finding")).toHaveLength(2);
    fireEvent.click(pill);
    expect(screen.getByText("high finding")).toBeTruthy();
  });
});
