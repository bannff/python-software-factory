import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { BridgeAdapterProvider, type BridgeAdapter } from "../index";
import { ItemListRenderer } from "../renderers/renderers-item-list";

const mount = (items: unknown[], extra: Record<string, unknown> = {}) => {
  let calls = 0;
  const adapter: BridgeAdapter = { callTool: async () => { calls += 1; return { items }; } };
  const node = {
    id: "n", component: "item_list", originalType: "item_list",
    props: { data_tool: "list", data_path: "$.items", item_key: "id", empty_message: "Nothing related yet.", ...extra },
  };
  const view = render(
    <BridgeAdapterProvider adapter={adapter}>
      <ItemListRenderer node={node} renderChildren={() => null} />
    </BridgeAdapterProvider>,
  );
  return { ...view, called: () => calls > 0 };
};

describe("ItemList hide_when_empty", () => {
  it("renders nothing once loaded with no items", async () => {
    const { container, called } = mount([], { hide_when_empty: true });
    await waitFor(() => expect(called()).toBe(true));
    await waitFor(() => expect(container.innerHTML).toBe(""));
    expect(screen.queryByText("Nothing related yet.")).toBeNull();
  });

  it("still renders rows when there are items", async () => {
    mount([{ id: "a", title: "Row A" }], { hide_when_empty: true, item_layout: { title: "$.title" } });
    expect(await screen.findByText("Row A")).toBeTruthy();
  });

  it("keeps the empty state when the prop is not set", async () => {
    mount([]);
    expect(await screen.findByText("Nothing related yet.")).toBeTruthy();
  });
});
