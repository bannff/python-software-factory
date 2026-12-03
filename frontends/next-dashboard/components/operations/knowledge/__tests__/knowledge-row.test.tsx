import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { KnowledgeRow } from "../knowledge-row";
import type { KnowledgeDocument } from "../knowledge-types";

const ID = "a6640800-c53e-45cd-bd29-bf4acef1b926";
const doc = (over: Partial<KnowledgeDocument> = {}): KnowledgeDocument => ({ id: ID, source: "runbook.md", ...over });
const row = (document: KnowledgeDocument, getDocument = vi.fn(async () => null as KnowledgeDocument | null)) => {
  render(<ul><KnowledgeRow document={document} getDocument={getDocument} onDelete={vi.fn()} deleting={false} /></ul>);
  return getDocument;
};
const open = () => fireEvent.click(screen.getByRole("button", { name: `Show document ${ID}` }));

describe("KnowledgeRow", () => {
  it("leads with the source and keeps the id short, full id on hover", () => {
    row(doc());
    expect(screen.getByText("runbook.md")).toBeTruthy();
    expect(screen.getByText("a6640800").getAttribute("title")).toBe(ID);
    expect(screen.queryByText(ID)).toBeNull();
  });

  it("names a document without a source plainly", () => {
    row(doc({ source: "" }));
    expect(screen.getByText("Untitled document")).toBeTruthy();
  });

  it("loads and shows the text when opened", async () => {
    const getDocument = row(doc(), vi.fn(async () => doc({ content: "Run migrations first." })));
    open();
    expect(await screen.findByText("Run migrations first.")).toBeTruthy();
    expect(getDocument).toHaveBeenCalledWith(ID);
    expect(screen.getByRole("button", { name: `Hide document ${ID}` }).getAttribute("aria-expanded")).toBe("true");
  });

  it.each([
    ["empty", doc({ content: "" }), /has no text/i],
    ["unreadable", null, /couldn.t be read/i],
  ])("says so when the document is %s", async (_label, result, text) => {
    row(doc(), vi.fn(async () => result));
    open();
    expect(await screen.findByText(text)).toBeTruthy();
  });

  it("shows a search hit's excerpt and score inline, without loading", () => {
    const getDocument = row(doc({ content: "Rollback restores the snapshot.", score: 0.58 }));
    expect(screen.getByText("Rollback restores the snapshot.")).toBeTruthy();
    expect(screen.getByText("58% match")).toBeTruthy();
    expect(getDocument).not.toHaveBeenCalled();
  });
});
