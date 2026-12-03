"use client";

import { ArrowLeft, Network } from "lucide-react";
import { useWorkbenchContext } from "@/lib/workbench-context";

const ACTION =
  "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground";

/**
 * Ways back out of Metrics when another page opened it. Only actions that
 * work are shown, so a direct visit shows nothing; the status stays in a
 * screen-reader-only live region.
 */
export function MetricsNavigationActions() {
  const {
    navigationRef, navigationStatus, canReturn, canOpenRelatedGraph,
    returnFromMetrics, openRelatedGraph,
  } = useWorkbenchContext();

  return (
    <>
      <p role="status" aria-live="polite" className="sr-only">{navigationStatus}</p>
      {(canReturn || canOpenRelatedGraph) && (
        <nav aria-label="Leave Metrics" className="flex flex-wrap gap-1 border-b border-border/50 px-3 py-1.5">
          {canReturn && navigationRef && (
            <button type="button" onClick={() => returnFromMetrics()} className={ACTION}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to {navigationRef.label}
            </button>
          )}
          {canOpenRelatedGraph && (
            <button type="button" onClick={() => openRelatedGraph()} title="Open the related graph" className={ACTION}>
              <Network className="h-3.5 w-3.5" aria-hidden="true" />
              Related graph
            </button>
          )}
        </nav>
      )}
    </>
  );
}
