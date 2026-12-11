import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const catalog = vi.hoisted(() => ({ models: [] as unknown[] }));
vi.mock("@/lib/hooks/use-model-catalog", () => ({ useModelCatalog: () => catalog }));

import { SessionModelField } from "../session-model-field";

beforeEach(() => { catalog.models = []; });

describe("SessionModelField", () => {
  it("names the model the selector runs and keeps the selector on hover", () => {
    catalog.models = [{ model_id: "openai-compat/local", effectiveModelId: "openai-compat/gemma4:12b", model: "gemma4:12b" }];
    render(<SessionModelField selector="openai-compat/local" />);
    expect(screen.getByText("gemma4:12b").getAttribute("title")).toBe("openai-compat/local");
  });

  it("shows the selector when the catalog cannot resolve it", () => {
    render(<SessionModelField selector="openrouter/x/y" />);
    expect(screen.getByText("openrouter/x/y")).toBeTruthy();
  });
});
