import React from "react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ItemRow } from "../renderers/renderers-item-row";
import type { ItemLayoutSpec } from "../renderers/renderers-item-list-utils";

const row = (layout: ItemLayoutSpec) => render(
  <ItemRow item={{ id: "a", label: "Training receipts" }} itemKey="a" layout={layout}
    badgeColorMap={{}} isExpanded={false} onToggle={() => {}} />,
);

describe("ItemRow value placeholder", () => {
  it("shows no dash when the list has no value column", () => {
    const { container } = row({ title: "$.label" });
    expect(container.textContent).not.toContain("—");
  });

  it("shows a dash when the configured value is missing", () => {
    const { container } = row({ title: "$.label", value: { path: "$.score" } });
    expect(container.textContent).toContain("—");
  });
});
