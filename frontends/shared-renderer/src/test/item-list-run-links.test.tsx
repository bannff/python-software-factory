import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BridgeAdapterProvider, type BridgeAdapter } from "../index";
import { ItemListRenderer } from "../renderers/renderers-item-list";

const node = () => ({
  id: "n", component: "item_list", originalType: "item_list",
  props: {
    data_tool: "games_list_sessions", data_path: "$.items",
    item_layout: { title: "$.name" },
    detail: { run_id_path: "$.config.run_id" },
  },
});

async function expandRow(adapter: BridgeAdapter, item: Record<string, unknown>) {
  const callTool = async () => ({ items: [item] });
  render(
    <BridgeAdapterProvider adapter={{ ...adapter, callTool }}>
      <ItemListRenderer node={node()} renderChildren={() => null} />
    </BridgeAdapterProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: /Session one/ }));
}

describe("ItemList detail run links", () => {
  it("hands the resolved run id to the host and shows what it renders", async () => {
    const runLinks = vi.fn((runId: string) => <span>links for {runId}</span>);
    await expandRow({ callTool: vi.fn(), runLinks }, { id: "s1", name: "Session one", config: { run_id: "run-42" } });
    expect(await screen.findByText("links for run-42")).toBeTruthy();
    expect(runLinks).toHaveBeenCalledWith("run-42");
  });

  it.each([
    ["missing", { id: "s1", name: "Session one", config: {} }],
    ["empty", { id: "s1", name: "Session one", config: { run_id: "" } }],
    ["null", { id: "s1", name: "Session one", config: { run_id: null } }],
  ])("asks the host for nothing when the run id is %s", async (_label, item) => {
    const runLinks = vi.fn(() => <span>links</span>);
    await expandRow({ callTool: vi.fn(), runLinks }, item);
    expect(runLinks).not.toHaveBeenCalled();
    expect(screen.queryByText("links")).toBeNull();
  });

  it("renders the detail without links when the host cannot link runs", async () => {
    await expandRow({ callTool: vi.fn() }, { id: "s1", name: "Session one", config: { run_id: "run-42" } });
    expect(screen.queryByText(/run-42/)).toBeNull();
  });
});
