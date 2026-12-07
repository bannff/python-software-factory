import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock("@/lib/hooks/use-mcp-connection", () => ({ useMcpConnection: () => ({ ready: true, status: "connected" }) }));
vi.mock("../prompts-api", () => ({ listFactoryPrompts: (...a: unknown[]) => mocks.list(...a), renderFactoryPrompt: vi.fn() }));
vi.mock("../authored-prompts-panel", () => ({ AuthoredPromptsPanel: () => null }));

import PromptsView from "../prompts-view";

beforeEach(() => mocks.list.mockReset());

describe("PromptsView counts", () => {
  it("uses the singular for one prompt, one registry and one argument", async () => {
    mocks.list.mockResolvedValue({
      prompts: [{ brick: "agent", name: "reason", description: "d", arguments: [{ name: "task", description: "t", required: true }] }],
      failedBricks: [],
    });
    render(<PromptsView />);
    expect(await screen.findByText("1 prompt · 1 registry")).toBeTruthy();
    expect(screen.getByText("1 argument")).toBeTruthy();
  });

  it("says one registry could not be inspected, in the singular", async () => {
    mocks.list.mockResolvedValue({ prompts: [{ brick: "agent", name: "reason", description: "d", arguments: [] }], failedBricks: ["ui"] });
    const { container } = render(<PromptsView />);
    await screen.findByText(/could not be inspected/);
    expect(container.textContent).toContain("1 registry could not be inspected");
  });
});
