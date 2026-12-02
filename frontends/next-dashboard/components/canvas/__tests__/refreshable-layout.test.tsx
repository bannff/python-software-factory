import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Refreshable } from "../refreshable";

describe("Refreshable layout", () => {
  it("puts the refresh control in its own row, not floating over the content", () => {
    render(<Refreshable label="evals"><button type="button">Run an eval</button></Refreshable>);
    const refresh = screen.getByRole("button", { name: "Refresh evals" });
    const action = screen.getByRole("button", { name: "Run an eval" });
    expect(refresh.className).not.toMatch(/\babsolute\b/);
    // The control's row comes before the content and does not contain it.
    const row = refresh.parentElement as HTMLElement;
    expect(row.contains(action)).toBe(false);
    expect(row.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
