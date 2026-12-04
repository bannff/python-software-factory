import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../run-links", () => ({ RunLinks: () => null }));

import { FocusedRunBanner } from "../focused-run-banner";

const RUN = "7721ebaf-1c2d-4e5f-8a9b-0c1d2e3f4a5b";

describe("FocusedRunBanner", () => {
  it("names the run by its short ID and keeps the full ID on hover", () => {
    render(<FocusedRunBanner runId={RUN} onClear={vi.fn()} label="Activity for this run" />);
    const name = screen.getByText("Run 7721ebaf");
    expect(name.getAttribute("title")).toBe(RUN);
    expect(screen.queryByText(RUN)).toBeNull();
  });
});
