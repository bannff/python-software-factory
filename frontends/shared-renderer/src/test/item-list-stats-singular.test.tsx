import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { BridgeAdapterProvider, type BridgeAdapter } from "../index";
import { ItemListRenderer } from "../renderers/renderers-item-list";

const mount = (summary: Record<string, unknown>, stats_singular?: Record<string, string>) => {
  const adapter: BridgeAdapter = {
    callTool: async (name: string) => (name === "summary" ? summary : { items: [{ id: "a" }] }),
  };
  const header = { stats_tool: "summary", stats_map: { games: "$.games", moves: "$.moves" }, stats_singular };
  const node = {
    id: "n", component: "item_list", originalType: "item_list",
    props: { data_tool: "list", data_path: "$.items", header },
  };
  return render(
    <BridgeAdapterProvider adapter={adapter}>
      <ItemListRenderer node={node} renderChildren={() => null} />
    </BridgeAdapterProvider>,
  );
};

describe("ItemList header singular labels", () => {
  it("uses the singular label for a count of one", async () => {
    mount({ games: 1, moves: 3 }, { games: "game", moves: "move" });
    expect(await screen.findByText("1 game · 3 moves")).toBeTruthy();
  });

  it("keeps the plural label for other counts", async () => {
    mount({ games: 2, moves: 1 }, { games: "game", moves: "move" });
    expect(await screen.findByText("2 games · 1 move")).toBeTruthy();
  });

  it("keeps the label as written when a spec gives no singulars", async () => {
    mount({ games: 1, moves: 1 });
    expect(await screen.findByText("1 games · 1 moves")).toBeTruthy();
  });
});
