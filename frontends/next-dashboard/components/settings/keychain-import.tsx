"use client";
import { useState } from "react";
import { importInferenceKey, type InferenceProvider, type InferenceStatus } from "./inference-settings-api";
import { inferenceFailure } from "./inference-settings-copy";

const FIELD = "w-full rounded-md border border-border/60 bg-background/50 px-3 py-2 text-xs outline-none";

/** Copy a key you already keep in your macOS Keychain, named by you; macOS asks you to allow it. */
export default function KeychainImport({ provider, profile, disabled, onImported }: {
  provider: InferenceProvider; profile: string; disabled: boolean; onImported: (next: InferenceStatus) => void;
}) {
  const [service, setService] = useState("");
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setBusy(true); setError(null);
    try {
      onImported(await importInferenceKey({ provider, service: service.trim(), account: account.trim(), profile: profile.trim() || undefined }));
      setService(""); setAccount("");
    } catch (cause) { setError(inferenceFailure("The key could not be imported.", cause)); }
    finally { setBusy(false); }
  };
  return <details className="text-xs">
    <summary className="cursor-pointer text-muted-foreground">Use a key already in your Keychain</summary>
    <div className="mt-2 grid gap-2">
      <label className="grid gap-1">Keychain item name (service)
        <input aria-label="Keychain service" value={service} className={FIELD} disabled={disabled || busy}
          onChange={(event) => setService(event.target.value)} /></label>
      <label className="grid gap-1">Account
        <input aria-label="Keychain account" value={account} className={FIELD} disabled={disabled || busy}
          onChange={(event) => setAccount(event.target.value)} /></label>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <button type="button" onClick={() => void run()} disabled={disabled || busy || !service.trim() || !account.trim()}
        className="w-fit rounded-md border border-border/60 px-3 py-2 disabled:opacity-50">Import key</button>
      <p className="text-[11px] text-muted-foreground">macOS will ask you to allow this one read. The key is copied into this app's own Keychain item and never shown.</p>
    </div>
  </details>;
}
