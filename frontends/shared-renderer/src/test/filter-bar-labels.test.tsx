import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FilterBarInline } from "../renderers/renderers-filter-bar";

describe("filter chip labels", () => {
  it("reads underscores as spaces", () => {
    render(<FilterBarInline values={["transfer", "bounty_escrow"]} />);
    expect(screen.getByText("bounty escrow")).toBeTruthy();
    expect(screen.queryByText(/bounty_escrow/)).toBeNull();
  });

  it("keeps dotted event codes readable", () => {
    render(<FilterBarInline values={["game.move", "game.created"]} />);
    expect(screen.getByText("Move")).toBeTruthy();
  });
});
