import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LineageRenderer } from "../renderers/renderers-lineage";
import { BridgeAdapterProvider } from "../index";
import type { ReactAdapterNode } from "../renderers/renderer-types";

const node = (props: Record<string, unknown>): ReactAdapterNode => ({ id: "t", component: "Lineage", originalType: "Lineage", props });
const adapter = { callTool: async () => ({}) };
const show = () => render(
  <BridgeAdapterProvider adapter={adapter}><LineageRenderer node={node({ data })} renderChildren={() => null} /></BridgeAdapterProvider>,
);

const RUN = "a47e4c1e-a839-41d1-9b6b-b3feb6eeb58e";
const data = {
  nodes: [
    { node_id: "training-run:1", entity_type: "TrainingRun", entity_id: RUN, source: "training_receipt", evidence: "persisted training receipt" },
    { node_id: "model:1", entity_type: "ModelArtifact", entity_id: `/tmp/models/${RUN}/mlflow-model`, source: "training_receipt", evidence: "non-empty model_path" },
  ],
  edges: [{ source: "training-run:1", target: "model:1", relation: "PRODUCED" }],
  missing_links: [{ node_id: "training-run:1", kinds: ["dataset", "registry_model"] }],
};

describe("Lineage reads in plain words", () => {
  it("names node types in words and shortens ids, keeping the full value as a tooltip", () => {
    show();
    expect(screen.getAllByText("Training run").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Model artifact").length).toBeGreaterThan(0);
    expect(screen.getByTitle(RUN).textContent).toBe("a47e4c1e");
    expect(screen.getByTitle(`/tmp/models/${RUN}/mlflow-model`).textContent).toBe("mlflow-model");
    expect(screen.queryByText("training_receipt")).toBeNull();
    expect(screen.queryByText("non-empty model_path")).toBeNull();
  });

  it("states each link with both ends", () => {
    show();
    const link = screen.getByTestId("lineage-links");
    expect(link.textContent).toContain("Training run a47e4c1e");
    expect(link.textContent).toContain("produced");
    expect(link.textContent).toContain("Model artifact mlflow-model");
    expect(link.textContent).not.toContain("PRODUCED");
  });

  it("lists missing links in words", () => {
    show();
    expect(screen.getByText("Not linked yet: dataset, registry model")).toBeTruthy();
  });
});
