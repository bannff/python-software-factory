import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
const mocks = vi.hoisted(() => ({ call: vi.fn() }));
vi.mock("@/lib/api", () => ({ callTool: mocks.call }));
import InferenceSettingsPanel from "../inference-settings-panel";

const status = (over: Record<string, unknown> = {}) => ({
  tool: "x", result: { ok: true, data: {
    chat_model: "", store: "the macOS Keychain", ollama_base_url: "http://localhost:11434",
    credentials: [{ provider: "openrouter", env_name: "OPENROUTER_API_KEY", source: "none" }], ...over,
  } },
});

beforeEach(() => { mocks.call.mockReset(); mocks.call.mockResolvedValue(status()); });

describe("Model settings", () => {
  it("says no model is configured yet and where keys will be kept", async () => {
    render(<InferenceSettingsPanel />);
    expect(await screen.findByText(/No model chosen yet/i)).toBeTruthy();
    expect(screen.getByText(/the macOS Keychain/)).toBeTruthy();
  });

  it("shows the saved provider and model so they can be edited", async () => {
    mocks.call.mockResolvedValue(status({ chat_model: "ollama/llama3.1" }));
    render(<InferenceSettingsPanel />);
    expect((await screen.findByRole("combobox", { name: "Provider" }) as HTMLSelectElement).value).toBe("ollama");
    expect((screen.getByRole("textbox", { name: "Model" }) as HTMLInputElement).value).toBe("llama3.1");
  });

  it("saves provider, model and key through the tool, then clears the key field", async () => {
    render(<InferenceSettingsPanel />);
    await screen.findByRole("textbox", { name: "Model" });
    fireEvent.change(screen.getByRole("textbox", { name: "Model" }), { target: { value: "openai/gpt-4o" } });
    fireEvent.change(screen.getByLabelText("API key"), { target: { value: "sk-test" } });
    mocks.call.mockResolvedValueOnce(status({
      chat_model: "openrouter/openai/gpt-4o",
      credentials: [{ provider: "openrouter", env_name: "OPENROUTER_API_KEY", source: "keychain" }],
    }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(mocks.call).toHaveBeenCalledWith("inference_configure",
      { provider: "openrouter", model: "openai/gpt-4o", api_key: "sk-test" }));
    expect(await screen.findByText(/Using openai\/gpt-4o via OpenRouter/)).toBeTruthy();
    expect((screen.getByLabelText("API key") as HTMLInputElement).value).toBe("");
    expect(screen.queryByDisplayValue("sk-test")).toBeNull();
  });

  it("shows the server's reason when a save is refused", async () => {
    render(<InferenceSettingsPanel />);
    await screen.findByRole("textbox", { name: "Model" });
    fireEvent.change(screen.getByRole("textbox", { name: "Model" }), { target: { value: "a/b" } });
    mocks.call.mockResolvedValueOnce({ tool: "x", result: { ok: false, error: "An API key is required for openrouter." } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toContain("An API key is required");
  });

  it("Ollama asks for an endpoint, not a key", async () => {
    render(<InferenceSettingsPanel />);
    await screen.findByLabelText("Provider");
    fireEvent.change(screen.getByLabelText("Provider"), { target: { value: "ollama" } });
    expect(screen.queryByLabelText("API key")).toBeNull();
    expect(screen.getByLabelText("Endpoint")).toBeTruthy();
  });

  it("names the model in use without internal ids, and labels whose key is missing for the chosen provider", async () => {
    mocks.call.mockResolvedValue(status({ chat_model: "openai-compat/localollama" }));
    render(<InferenceSettingsPanel />);
    expect(await screen.findByText("Using the localollama OpenAI-compatible endpoint.")).toBeTruthy();
    expect(screen.queryByText(/openai-compat\//)).toBeNull();
    expect(screen.getByText("Endpoint key: not set.")).toBeTruthy();
  });

  it("explains an owner refusal instead of printing its code", async () => {
    render(<InferenceSettingsPanel />);
    await screen.findByRole("textbox", { name: "Model" });
    fireEvent.change(screen.getByRole("textbox", { name: "Model" }), { target: { value: "a/b" } });
    mocks.call.mockResolvedValueOnce({ tool: "x", result: { ok: false, error: "inference_owner_required" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("only be changed by you");
    expect(alert.textContent).not.toContain("inference_owner_required");
  });

  it("saves an OpenAI-compatible endpoint under its own name and shows its key state", async () => {
    render(<InferenceSettingsPanel />);
    await screen.findByLabelText("Provider");
    fireEvent.change(screen.getByLabelText("Provider"), { target: { value: "openai-compat" } });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "opencode" } });
    fireEvent.change(screen.getByLabelText("Endpoint"), { target: { value: "http://localhost:4096/v1" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Model" }), { target: { value: "big-pickle" } });
    fireEvent.change(screen.getByLabelText("API key"), { target: { value: "sk-test" } });
    mocks.call.mockResolvedValueOnce(status({
      chat_model: "openai-compat/opencode", compat_profile: "opencode", compat_model: "big-pickle",
      compat_base_url: "http://localhost:4096/v1",
      credentials: [{ provider: "openai-compat", env_name: "OPENCODE_API_KEY", source: "keychain" }],
    }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(mocks.call).toHaveBeenCalledWith("inference_configure", {
      provider: "openai-compat", model: "big-pickle", api_key: "sk-test",
      base_url: "http://localhost:4096/v1", profile: "opencode",
    }));
    expect(await screen.findByText("Endpoint key: saved on this machine.")).toBeTruthy();
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("opencode");
    expect(screen.queryByDisplayValue("sk-test")).toBeNull();
  });

  it("cannot save an endpoint without a name and address", async () => {
    render(<InferenceSettingsPanel />);
    await screen.findByLabelText("Provider");
    fireEvent.change(screen.getByLabelText("Provider"), { target: { value: "openai-compat" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Model" }), { target: { value: "m" } });
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("does not claim a key for an endpoint name that has none saved", async () => {
    mocks.call.mockResolvedValue(status({
      chat_model: "openai-compat/opencode", compat_profile: "opencode", compat_model: "m",
      credentials: [{ provider: "openai-compat", env_name: "OPENCODE_API_KEY", source: "keychain" }],
    }));
    render(<InferenceSettingsPanel />);
    expect(await screen.findByText("Endpoint key: saved on this machine.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "other" } });
    expect(screen.getByText("Endpoint key: not set.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Remove saved key" })).toBeNull();
  });

  it("imports a key from a Keychain item the person names, and never shows it", async () => {
    mocks.call.mockResolvedValue(status({ keychain_import: true }));
    render(<InferenceSettingsPanel />);
    await screen.findByLabelText("Provider");
    fireEvent.click(screen.getByText("Use a key already in your Keychain"));
    fireEvent.change(screen.getByLabelText("Keychain service"), { target: { value: "openrouter" } });
    fireEvent.change(screen.getByLabelText("Keychain account"), { target: { value: "me" } });
    mocks.call.mockResolvedValueOnce(status({
      keychain_import: true,
      credentials: [{ provider: "openrouter", env_name: "OPENROUTER_API_KEY", source: "keychain" }],
    }));
    fireEvent.click(screen.getByRole("button", { name: "Import key" }));
    await waitFor(() => expect(mocks.call).toHaveBeenCalledWith("inference_import_key",
      { provider: "openrouter", service: "openrouter", account: "me" }));
    expect(await screen.findByText("OpenRouter key: saved on this machine.")).toBeTruthy();
  });

  it("offers the import only where the store is the macOS Keychain", async () => {
    render(<InferenceSettingsPanel />);
    await screen.findByLabelText("Provider");
    expect(screen.queryByText("Use a key already in your Keychain")).toBeNull();
  });
});
