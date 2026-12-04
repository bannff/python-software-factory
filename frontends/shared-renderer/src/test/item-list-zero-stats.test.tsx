import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { BridgeAdapterProvider, type BridgeAdapter } from "../index";
import { ItemListRenderer } from "../renderers/renderers-item-list";

const header = { stats_tool: "summary", stats_map: { runs: "$.total", rewarded: "$.rewarded" } };

const mount = (summary: Record<string, unknown>, items: unknown[] = []) => {
  const adapter: BridgeAdapter = {
    callTool: async (name: string) => (name === "summary" ? summary : { items }),
  };
  const node = {
    id: "n", component: "item_list", originalType: "item_list",
    props: { data_tool: "list", data_path: "items", empty_message: "No learning runs yet.", header },
  };
  return render(
    <BridgeAdapterProvider adapter={adapter}>
      <ItemListRenderer node={node} renderChildren={() => null} />
    </BridgeAdapterProvider>,
  );
};

describe("ItemList header stats", () => {
  it("shows no stats line when every count is zero", async () => {
    mount({ total: 0, rewarded: 0 });
    await screen.findByText("No learning runs yet.");
    expect(screen.queryByText(/0 runs/)).toBeNull();
    expect(screen.queryByTestId("item-list-header")).toBeNull();
  });

  it("shows the stats line once any count is non-zero", async () => {
    mount({ total: 2, rewarded: 0 }, [{ id: "a" }, { id: "b" }]);
    expect(await screen.findByText("2 runs · 0 rewarded")).toBeTruthy();
  });
});
