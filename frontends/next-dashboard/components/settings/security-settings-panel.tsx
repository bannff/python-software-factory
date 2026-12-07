"use client";
import { errorReason, withReason } from "@/lib/error-reason";
import { Code2, ShieldAlert, SquareCode } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  getApprovalPolicy, listApprovalToolNames, updateApprovalPolicy,
  type ApprovalMode, type ApprovalPolicy,
} from "./approval-policy-api";

const POSTURE = [
  { icon: Code2, title: "Local commands", detail: "Project checks use a short list of approved test and build commands. Unsafe paths, URLs, and arguments are refused." },
  { icon: ShieldAlert, title: "Confirmations", detail: "In Ask mode, anything that changes definitions and any tool you add below asks you to Approve or Deny. Yolo mode never asks." },
  { icon: SquareCode, title: "Embedded content", detail: "Embedded pages run in a restricted frame. Tool actions and outside origins must pass allowlists." },
] as const;
const EMPTY: ApprovalPolicy = { toolNames: [], revision: 0, mode: "ask" };
const MODES: { value: ApprovalMode; label: string; detail: string }[] = [
  { value: "ask", label: "Ask first", detail: "Agents ask before changing definitions, and before any tool listed below." },
  { value: "yolo", label: "Yolo", detail: "Agents never pause, including for changes to definitions." },
];

export default function SecuritySettingsPanel() {
  const [policy, setPolicy] = useState(EMPTY);
  const [catalog, setCatalog] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [saved, names] = await Promise.all([getApprovalPolicy(), listApprovalToolNames()]);
      setPolicy(saved); setCatalog(names);
    } catch (cause) { setError(withReason("Approval settings are unavailable.", errorReason(cause))); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return policy.toolNames;
    return catalog.filter((name) => name.toLowerCase().includes(needle)).slice(0, 50);
  }, [catalog, policy.toolNames, query]);
  const save = async (next: ApprovalPolicy) => {
    setBusy(true); setError(null);
    try { setPolicy(await updateApprovalPolicy(next)); }
    catch (cause) { await load(); setError(withReason("Approval settings could not be saved. Current values were reloaded.", errorReason(cause))); }
    finally { setBusy(false); }
  };
  const toggle = async (name: string, required: boolean) => {
    const toolNames = required
      ? [...new Set([...policy.toolNames, name])].sort()
      : policy.toolNames.filter((item) => item !== name);
    await save({ ...policy, toolNames });
  };
  return <section aria-labelledby="security-settings-title" className="rounded-lg border border-border/50 bg-card/30 p-5">
    <h2 id="security-settings-title" className="text-sm font-semibold">Security</h2>
    <p className="mt-0.5 text-xs text-muted-foreground">Choose the tools that must ask before running.</p>
    <div className="mt-4 grid gap-3 @xl:grid-cols-3">{POSTURE.map((item) => <article key={item.title} className="rounded-md border border-border/40 p-3">
      <item.icon className="h-4 w-4 text-violet-400" /><h3 className="mt-2 text-sm font-medium">{item.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{item.detail}</p>
    </article>)}</div>
    <fieldset className="mt-4 rounded-md border border-border/40 p-4" disabled={loading || busy}>
      <legend className="px-1 text-sm font-medium">Approval mode</legend>
      <div className="grid gap-2 @xl:grid-cols-2">{MODES.map((item) => <label key={item.value} className="flex items-start gap-2 rounded px-2 py-1.5 text-xs hover:bg-muted/30">
        <input type="radio" name="approval-mode" checked={policy.mode === item.value}
          onChange={() => void save({ ...policy, mode: item.value })} />
        <span><span className="font-medium">{item.label}</span><span className="block text-muted-foreground">{item.detail}</span></span></label>)}</div>
    </fieldset>
    <div className="mt-4 rounded-md border border-border/40 p-4">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-sm font-medium">Require approval</h3>
        <p className="mt-1 text-xs text-muted-foreground">Search exact tool names. Selected tools pause in the existing chat approval card.</p></div>
        <span className="text-xs text-muted-foreground">{policy.toolNames.length} selected</span></div>
      <label className="mt-3 block"><span className="sr-only">Search approval tools</span><input aria-label="Search approval tools" value={query}
        onChange={(event) => setQuery(event.target.value)} placeholder="Search tools to add…" disabled={loading || busy}
        className="w-full rounded-md border border-border/60 bg-background/50 px-3 py-2 text-xs outline-none" /></label>
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
      {loading ? <p className="mt-3 text-xs text-muted-foreground">Loading approval settings…</p>
        : rows.length === 0 ? <p className="mt-3 text-xs text-muted-foreground">{query ? "No matching tools." : "No extra tools listed. Definition changes still ask in Ask mode."}</p>
          : <div className="mt-3 max-h-48 space-y-1 overflow-y-auto">{rows.map((name) => <label key={name} className="flex items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-muted/30">
            <input type="checkbox" checked={policy.toolNames.includes(name)} disabled={busy}
              onChange={(event) => void toggle(name, event.target.checked)} /><code className="break-all">{name}</code></label>)}</div>}
    </div>
  </section>;
}
