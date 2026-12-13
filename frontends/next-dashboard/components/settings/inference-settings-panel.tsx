"use client";
import { useEffect, useState } from "react";
import {
  clearInferenceKey, configureInference, getInferenceStatus,
  type InferenceProvider, type InferenceStatus,
} from "./inference-settings-api";
import KeychainImport from "./keychain-import";
import { chatModelLabel, inferenceFailure } from "./inference-settings-copy";

const FIELD = "w-full rounded-md border border-border/60 bg-background/50 px-3 py-2 text-xs outline-none";
const KEY_NOTE = { keychain: "saved on this machine", env: "provided by the environment", none: "not set" } as const;

interface ProviderChoice { label: string; keyName: string | null; endpoint: boolean; modelHint: string; keyHint: string }
const PROVIDERS: Readonly<Record<InferenceProvider, ProviderChoice>> = {
  openrouter: { label: "OpenRouter", keyName: "OpenRouter", endpoint: false, modelHint: "e.g. anthropic/claude-sonnet-4", keyHint: "sk-or-…" },
  ollama: { label: "Ollama (local)", keyName: null, endpoint: true, modelHint: "e.g. llama3.1", keyHint: "" },
  "openai-compat": { label: "OpenAI-compatible endpoint", keyName: "Endpoint", endpoint: true, modelHint: "the model name the endpoint uses", keyHint: "the endpoint's API key" },
};
const isProvider = (value: string): value is InferenceProvider => value in PROVIDERS;

/** Pick the provider and model, and keep the key in the OS keychain (write-only). */
export default function InferenceSettingsPanel() {
  const [status, setStatus] = useState<InferenceStatus | null>(null);
  const [provider, setProvider] = useState<InferenceProvider>("openrouter");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [profile, setProfile] = useState("");
  const [urls, setUrls] = useState({ ollama: "", compat: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const choice = PROVIDERS[provider];
  // The reported key belongs to the saved name; a different typed name has no key yet.
  const keySource = provider === "openai-compat" && profile.trim() !== status?.compat.profile
    ? "none" : status?.keySources[provider] ?? "none";

  const adopt = (next: InferenceStatus) => {
    setStatus(next); setUrls({ ollama: next.ollamaBaseUrl, compat: next.compat.baseUrl });
    const [saved, ...rest] = next.chatModel.split("/");
    if (saved === "openai-compat") { setProvider(saved); setProfile(next.compat.profile || rest[0] || ""); setModel(next.compat.model); }
    else if (saved === "openrouter" || saved === "ollama") { setProvider(saved); setModel(rest.join("/")); }
  };
  useEffect(() => {
    getInferenceStatus().then(adopt)
      .catch((cause) => setError(inferenceFailure("Model settings are unavailable.", cause)));
  }, []);

  const run = async (task: () => Promise<InferenceStatus>, failure: string) => {
    setBusy(true); setError(null);
    try { adopt(await task()); setApiKey(""); }
    catch (cause) { setError(inferenceFailure(failure, cause)); }
    finally { setBusy(false); }
  };
  const endpoint = provider === "ollama" ? urls.ollama : urls.compat;
  const save = () => run(() => configureInference({
    provider, model: model.trim(), apiKey: apiKey || undefined,
    baseUrl: choice.endpoint ? endpoint.trim() : undefined,
    profile: provider === "openai-compat" ? profile.trim() : undefined,
  }), "Model could not be saved.");
  const ready = model.trim() && (provider !== "openai-compat" || (profile.trim() && endpoint.trim()));

  return <section aria-labelledby="inference-settings-title" className="rounded-lg border border-border/50 bg-card/30 p-5">
    <h2 id="inference-settings-title" className="text-sm font-semibold">Model</h2>
    <p className="mt-0.5 text-xs text-muted-foreground">
      Choose where chat runs. Keys are kept in {status?.store ?? "your system keychain"} and never shown again.
    </p>
    {status && <p className="mt-3 text-xs">{status.chatModel
      ? <>Using {chatModelLabel(status.chatModel)}.</> : <>No model chosen yet — pick one below.</>}</p>}
    {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
    <div className="mt-4 grid gap-3 sm:max-w-md">
      <label className="grid gap-1 text-xs">Provider
        <select aria-label="Provider" value={provider} disabled={busy} className={FIELD}
          onChange={(event) => isProvider(event.target.value) && setProvider(event.target.value)}>
          {Object.entries(PROVIDERS).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
      {provider === "openai-compat" && <label className="grid gap-1 text-xs">Name
        <input aria-label="Name" value={profile} disabled={busy} className={FIELD} placeholder="e.g. opencode"
          onChange={(event) => setProfile(event.target.value)} /></label>}
      {choice.endpoint && <label className="grid gap-1 text-xs">Endpoint
        <input aria-label="Endpoint" value={endpoint} disabled={busy} className={FIELD}
          placeholder={provider === "openai-compat" ? "e.g. http://localhost:4096/v1" : undefined}
          onChange={(event) => setUrls({ ...urls, [provider === "ollama" ? "ollama" : "compat"]: event.target.value })} /></label>}
      <label className="grid gap-1 text-xs">Model
        <input aria-label="Model" value={model} disabled={busy} className={FIELD} placeholder={choice.modelHint}
          onChange={(event) => setModel(event.target.value)} /></label>
      {choice.keyHint && <label className="grid gap-1 text-xs">API key
        <input aria-label="API key" type="password" autoComplete="off" value={apiKey} disabled={busy}
          className={FIELD} placeholder={keySource === "none" ? choice.keyHint : "Leave blank to keep the current key"}
          onChange={(event) => setApiKey(event.target.value)} />
        {status && <span className="text-[11px] text-muted-foreground">{choice.keyName} key: {KEY_NOTE[keySource]}.</span>}</label>}
      {choice.keyHint && status?.keychainImport && (provider !== "openai-compat" || profile.trim()) &&
        <KeychainImport provider={provider} profile={provider === "openai-compat" ? profile : ""} disabled={busy}
          onImported={adopt} />}
      <div className="flex gap-2">
        <button type="button" onClick={() => void save()} disabled={busy || !ready}
          className="rounded-md bg-violet-600 px-3 py-2 text-xs font-medium text-white disabled:opacity-50">Save</button>
        {choice.keyHint && keySource === "keychain" && <button type="button" disabled={busy}
          onClick={() => void run(() => clearInferenceKey(provider, profile.trim() || undefined), "Key could not be removed.")}
          className="rounded-md border border-border/60 px-3 py-2 text-xs disabled:opacity-50">Remove saved key</button>}
      </div>
    </div>
    <p className="mt-4 text-[11px] text-muted-foreground">
      A model set in the environment (for CI or headless runs) still works; a choice saved here takes priority.
      An endpoint must be on this machine unless an operator allowlisted it in the environment. Restart is not needed.
    </p>
  </section>;
}
