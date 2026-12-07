import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ get: vi.fn(), list: vi.fn(), update: vi.fn() }));
vi.mock("../approval-policy-api", () => ({
  getApprovalPolicy: (...args: unknown[]) => mocks.get(...args),
  listApprovalToolNames: (...args: unknown[]) => mocks.list(...args),
  updateApprovalPolicy: (...args: unknown[]) => mocks.update(...args),
}));
import SecuritySettingsPanel from "../security-settings-panel";

beforeEach(() => {
  mocks.get.mockReset().mockResolvedValue({ toolNames: [], revision: 0, mode: "ask" });
  mocks.list.mockReset().mockResolvedValue([
    "devtools_read_file", "devtools_run_command", "memory_retrieve",
  ]);
  mocks.update.mockReset().mockResolvedValue({
    toolNames: ["devtools_run_command"], revision: 1, mode: "ask",
  });
});

describe("Security approval list", () => {
  it("searches exact catalog names and saves one selected tool", async () => {
    render(<SecuritySettingsPanel />);
    const search = await screen.findByLabelText("Search approval tools");
    fireEvent.change(search, { target: { value: "run_command" } });
    const choice = await screen.findByRole("checkbox");
    fireEvent.click(choice);
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({
      toolNames: ["devtools_run_command"], revision: 0, mode: "ask",
    }));
    expect(await screen.findByText("1 selected")).toBeTruthy();
  });

  it("switches to yolo and keeps the rest of the policy", async () => {
    mocks.update.mockResolvedValue({ toolNames: [], revision: 1, mode: "yolo" });
    render(<SecuritySettingsPanel />);
    const ask = await screen.findByRole("radio", { name: /Ask first/ });
    expect((ask as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: /Yolo/ }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({
      toolNames: [], revision: 0, mode: "yolo",
    }));
    await waitFor(() => expect((screen.getByRole("radio", { name: /Yolo/ }) as HTMLInputElement).checked).toBe(true));
  });

  it("refetches current policy after a save conflict", async () => {
    mocks.update.mockRejectedValue(new Error("conflict"));
    render(<SecuritySettingsPanel />);
    const search = await screen.findByLabelText("Search approval tools");
    fireEvent.change(search, { target: { value: "run_command" } });
    fireEvent.click(await screen.findByRole("checkbox"));
    await waitFor(() => expect(mocks.get).toHaveBeenCalledTimes(2));
    expect((await screen.findByRole("alert")).textContent).toContain("could not be saved");
  });
});

describe("Security approval list load failure", () => {
  it("says why the policy could not be loaded", async () => {
    mocks.get.mockRejectedValue(Object.assign(new Error("API 502: Tool 'x' failed"), { reason: "approval_store_locked" }));
    render(<SecuritySettingsPanel />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("approval_store_locked");
  });
});
