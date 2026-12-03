import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const workbench = { activeView: "ml", focusRun: vi.fn(), switchView: vi.fn() };
vi.mock("@/lib/workbench-context", () => ({ useOptionalWorkbenchContext: () => workbench }));

import { NextBridgeAdapter } from "../next-bridge-adapter";

describe("NextBridgeAdapter.runLinks", () => {
  it("renders the dashboard's run links for spec-driven rows", () => {
    render(<>{new NextBridgeAdapter().runLinks("run-9")}</>);
    fireEvent.click(screen.getByRole("button", { name: "Open run in Timeline" }));
    expect(workbench.focusRun).toHaveBeenCalledWith("run-9");
    expect(workbench.switchView).toHaveBeenCalledWith("timeline-v2");
  });
});
