import { describe, expect, it } from "vitest";
import { hasReplyText } from "../feedback-message-slot";

describe("hasReplyText", () => {
  it("is false for a step that only calls a tool", () => {
    expect(hasReplyText({ content: "" })).toBe(false);
    expect(hasReplyText({ content: "  \n" })).toBe(false);
    expect(hasReplyText({})).toBe(false);
  });

  it("is true for a step with reply text", () => {
    expect(hasReplyText({ content: "Checking." })).toBe(true);
  });
});
