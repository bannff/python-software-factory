"use client";

import { BarChart3, FlaskConical, GitBranch, Network, ShieldAlert, type LucideIcon } from "lucide-react";
import { useOptionalWorkbenchContext } from "@/lib/workbench-context";
import type { CanvasViewId } from "@/lib/types";

/** Every page that narrows itself to the focused run. Add a page here and it gains links everywhere. */
const RUN_PAGES: { view: CanvasViewId; label: string; icon: LucideIcon }[] = [
  { view: "timeline-v2", label: "Timeline", icon: GitBranch },
  { view: "graph", label: "Graph", icon: Network },
  { view: "findings", label: "Findings", icon: ShieldAlert },
  { view: "evals", label: "Evals", icon: FlaskConical },
  { view: "metrics", label: "Metrics", icon: BarChart3 },
];

/** The same run, one click away on the other pages that know it. */
export function RunLinks({ runId }: { runId?: string }) {
  const workbench = useOptionalWorkbenchContext();
  if (!runId || !workbench) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {RUN_PAGES.filter(({ view }) => view !== workbench.activeView).map(({ view, label, icon: Icon }) => (
        <button key={view} type="button" aria-label={`Open run in ${label}`} title={`Open run in ${label}`}
          onClick={(event) => { event.stopPropagation(); workbench.focusRun(runId); workbench.switchView(view); }}
          className="inline-flex items-center gap-1 rounded-md border border-border/50 px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground">
          <Icon className="h-3 w-3" aria-hidden /> {label}
        </button>
      ))}
    </div>
  );
}
