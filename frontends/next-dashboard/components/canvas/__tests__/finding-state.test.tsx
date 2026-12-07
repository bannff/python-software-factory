import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const callTool = vi.fn();
vi.mock("@/lib/api", () => ({ callTool: (...a: unknown[]) => callTool(...a) }));

import { FindingState, STATE_LABELS } from "../finding-state";

const ok = (data: unknown) => ({ schema_version: "v1", ok: true, data });
beforeEach(() => { callTool.mockReset(); });

describe("FindingState", () => {
  it("labels the oracle states in plain words", () => {
    expect(STATE_LABELS).toEqual({ candidate: "Open", verifying: "Verifying", verified: "Confirmed", refuted: "Dismissed" });
    render(<FindingState findingId="f1" state="candidate" />);
    expect(screen.getByRole("button", { name: "Open" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("sets the chosen state through graph_set_finding_state", async () => {
    callTool.mockResolvedValue(ok({ finding_id: "f1", state: "verified" }));
    render(<FindingState findingId="f1" state="candidate" />);
    fireEvent.click(screen.getByRole("button", { name: "Confirmed" }));
    await waitFor(() => expect(callTool).toHaveBeenCalledWith("graph_set_finding_state", { finding_id: "f1", state: "verified" }));
  });

  it.each([
    ["finding_not_found", "That finding no longer exists."],
    ["invalid_finding_state", "That state isn’t available."],
    ["unknown_backend", "Findings can’t be changed on this server."],
  ])("explains %s in plain words", async (code, copy) => {
    callTool.mockImplementation(async () => { throw Object.assign(new Error(code), { reason: code }); });
    render(<FindingState findingId="f1" state="candidate" />);
    fireEvent.click(screen.getByRole("button", { name: "Dismissed" }));
    const alert = (await screen.findByRole("alert")).textContent ?? "";
    expect(alert).toContain(copy);
    expect(alert).not.toContain(code);
  });

  it("never prints an unknown machine code", async () => {
    callTool.mockImplementation(async () => { throw Object.assign(new Error("some_new_code"), { reason: "some_new_code" }); });
    render(<FindingState findingId="f1" state="candidate" />);
    fireEvent.click(screen.getByRole("button", { name: "Dismissed" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Couldn’t change the state.");
  });
});
