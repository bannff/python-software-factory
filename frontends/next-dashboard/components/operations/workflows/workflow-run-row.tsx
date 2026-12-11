"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Loader2, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatWhen } from "@/lib/format-when";
import { RunLinks } from "@/components/canvas/run-links";
import { RunStatusIcon } from "@/components/canvas/run-status-icon";
import type { WorkflowRun } from "./workflow-library-types";
import { WorkflowRunDetailPanel } from "./workflow-run-detail";

const CANCELLABLE: ReadonlySet<string> = new Set(["pending", "running", "waiting"]);
const ICON_BUTTON = "rounded-md border border-border/60 p-1.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground disabled:opacity-50";

/** One run: status icon, workflow, start time, short id; details and links on demand. */
export function WorkflowRunRow({ run, busy, failure, onCancel }: {
  run: WorkflowRun; busy: boolean; failure: ReactNode; onCancel: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li role="listitem" className="rounded-lg border border-border/60 bg-card/20 p-3 text-xs">
      <div className="flex items-center gap-2">
        <RunStatusIcon status={run.status} />
        <span className="font-medium text-foreground">{run.workflowId}</span>
        <span className="text-muted-foreground">{run.status}</span>
        <span title={run.runId} className="font-mono text-[10px] text-muted-foreground/60">{run.runId.slice(0, 8)}</span>
        <span className="flex-1" />
        {run.startedAt && <time dateTime={run.startedAt} className="shrink-0 text-muted-foreground">{formatWhen(run.startedAt)}</time>}
        {CANCELLABLE.has(run.status) && (
          <button type="button" onClick={onCancel} disabled={busy} aria-label={`Cancel run ${run.runId}`} title="Cancel run" className={ICON_BUTTON}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Square className="h-3.5 w-3.5" aria-hidden />}
          </button>
        )}
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
          aria-label={`${open ? "Hide" : "Show"} details for run ${run.runId}`} title={open ? "Hide details" : "Details"} className={ICON_BUTTON}>
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
      </div>
      {run.error && <p className={cn("mt-1", run.status === "cancelled" ? "text-muted-foreground" : "text-destructive")}>{run.error}</p>}
      {failure}
      {open && (
        <div className="mt-2 grid gap-2">
          <RunLinks runId={run.runId} />
          <WorkflowRunDetailPanel runId={run.runId} />
        </div>
      )}
    </li>
  );
}
