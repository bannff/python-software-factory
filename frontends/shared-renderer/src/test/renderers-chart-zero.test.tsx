import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ComponentTree } from "../renderers/component-renderer";

vi.mock("../renderers/use-tool-data", () => ({
  useToolData: () => ({ data: null, loading: false, error: null }),
}));

function chart(props: Record<string, unknown>) {
  return [{ id: "c", component: "Chart", originalType: "Chart", props }];
}

describe("ChartRenderer all-zero series", () => {
  it("shows the empty state instead of bars when every value is 0", () => {
    render(<ComponentTree nodes={chart({
      data: [{ label: "Active", value: 0 }, { label: "Finished", value: 0 }],
      xKey: "label", yKey: "value", empty_state: "Create a game to populate the session overview.",
    })} />);
    expect(screen.queryAllByTestId("chart-bar")).toHaveLength(0);
    expect(screen.getByText("Create a game to populate the session overview.")).toBeTruthy();
  });

  it("keeps zero bars when any value is non-zero", () => {
    render(<ComponentTree nodes={chart({
      data: [{ label: "Active", value: 0 }, { label: "Finished", value: 2 }],
      xKey: "label", yKey: "value", empty_state: "nothing",
    })} />);
    expect(screen.getAllByTestId("chart-bar")).toHaveLength(2);
    expect(screen.queryByText("nothing")).toBeNull();
  });
});
