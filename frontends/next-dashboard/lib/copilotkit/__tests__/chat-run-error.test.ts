import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import { chatRunErrorNotice, handleCopilotError } from "../chat-run-error";

const event = (message: string, context: Record<string, unknown> = {}) => ({
  error: new Error(message), code: "agent_run_error_event", context,
});

beforeEach(() => { toast.error.mockReset(); });

describe("chatRunErrorNotice", () => {
  it("recognises the typed code", () => {
    expect(chatRunErrorNotice(event("anything", { runtimeErrorCode: "model_not_configured" })))
      .toMatch(/no chat model is ready/i);
  });

  it("falls back to the message text when the stream carries no code", () => {
    const notice = chatRunErrorNotice(event("No chat model configured yet: set COMPANION_X_CHAT_MODEL (or an openai-compat profile)"));
    expect(notice).toMatch(/no chat model is ready/i);
  });

  it("never leaks the env var name into the notice", () => {
    const notice = chatRunErrorNotice(event("x", { runtimeErrorCode: "model_not_configured" })) ?? "";
    expect(notice).not.toContain("COMPANION_X_CHAT_MODEL");
  });

  it("points at the screen that fixes it", () => {
    expect(chatRunErrorNotice(event("x", { runtimeErrorCode: "model_not_configured" })))
      .toContain("Settings → Model");
  });

  it("passes on what the server said about a failed run", () => {
    expect(chatRunErrorNotice(event("LLM provider rate limit reached — wait a moment and try again.")))
      .toBe("LLM provider rate limit reached — wait a moment and try again.");
  });

  it("replaces request-validation detail with plain words", () => {
    expect(chatRunErrorNotice(event("Invalid tools[]: tools.0.name: field required")))
      .toBe("Chat couldn’t run that request. Please retry.");
  });

  it("leaves errors that are not a failed run to CopilotKit", () => {
    expect(chatRunErrorNotice({ ...event("socket closed"), code: "runtime_info_fetch_failed" })).toBeNull();
  });
});

describe("handleCopilotError", () => {
  it("shows one notice for a known error", () => {
    handleCopilotError(event("x", { runtimeErrorCode: "model_not_configured" }));
    expect(toast.error).toHaveBeenCalledOnce();
  });

  it("stays quiet for errors that are not a failed run", () => {
    handleCopilotError({ ...event("boom"), code: "tool_handler_failed" });
    expect(toast.error).not.toHaveBeenCalled();
  });
});
