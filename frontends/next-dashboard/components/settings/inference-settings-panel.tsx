"use client";
import { useEffect, useState } from "react";
import {
  clearInferenceKey, configureInference, getInferenceStatus,
  type InferenceProvider, type InferenceStatus,
} from "./inference-settings-api";
import { chatModelLabel, inferenceFailure } from "./inference-settings-copy";

const FIELD = "w-full rounded-md border border-border/60 bg-background/50 px-3 py-2 text-xs outline-none";
const KEY_NOTE = { keychain: "saved on this machine", env: "provided by the environment", none: "not set" } as const;

/** Pick the provider and model, and keep the key in the OS keychain (write-only). */
export default function InferenceSettingsPanel() {
  const [status, setStatus] = useState<InferenceStatus | null>(null);
  const [provider, setProvider] = useState<InferenceProvider>("openrouter");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const adopt = (next: InferenceStatus) => {
    setStatus(next); setBaseUrl(next.ollamaBaseUrl);
    const [saved, ...rest] = next.chatModel.split("/");
    if (saved === "openrouter" || saved === "ollama") { setProvider(saved); setModel(rest.join("/")); }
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
  const save = () => run(() => configureInference({
    provider, model: model.trim(), apiKey: apiKey || undefined,
    baseUrl: provider === "ollama" ? baseUrl : undefined,
  }), "Model could not be saved.");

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
          onChange={(event) => setProvider(event.target.value as InferenceProvider)}>
          <option value="openrouter">OpenRouter</option>
          <option value="ollama">Ollama (local)</option>
        </select></label>
      <label className="grid gap-1 text-xs">Model
        <input aria-label="Model" value={model} disabled={busy} className={FIELD}
          placeholder={provider === "openrouter" ? "e.g. anthropic/claude-sonnet-4" : "e.g. llama3.1"}
          onChange={(event) => setModel(event.target.value)} /></label>
      {provider === "openrouter" ? <label className="grid gap-1 text-xs">API key
        <input aria-label="API key" type="password" autoComplete="off" value={apiKey} disabled={busy}
          className={FIELD} placeholder={status?.keySource === "none" ? "sk-or-…" : "Leave blank to keep the current key"}
          onChange={(event) => setApiKey(event.target.value)} />
        {status && <span className="text-[11px] text-muted-foreground">OpenRouter key: {KEY_NOTE[status.keySource]}.</span>}</label>
        : <label className="grid gap-1 text-xs">Endpoint
          <input aria-label="Endpoint" value={baseUrl} disabled={busy} className={FIELD}
            onChange={(event) => setBaseUrl(event.target.value)} /></label>}
      <div className="flex gap-2">
        <button type="button" onClick={() => void save()} disabled={busy || !model.trim()}
          className="rounded-md bg-violet-600 px-3 py-2 text-xs font-medium text-white disabled:opacity-50">Save</button>
        {provider === "openrouter" && status?.keySource === "keychain" && <button type="button" disabled={busy}
          onClick={() => void run(() => clearInferenceKey("openrouter"), "Key could not be removed.")}
          className="rounded-md border border-border/60 px-3 py-2 text-xs disabled:opacity-50">Remove saved key</button>}
      </div>
    </div>
    <p className="mt-4 text-[11px] text-muted-foreground">
      A model set in the environment (for CI or headless runs) still works; a choice saved here takes priority.
      Restart is not needed.
    </p>
  </section>;
}
