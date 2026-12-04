"use client";

import { Network, RefreshCw } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

interface EmptyGraphProps {
  loading: boolean;
  hasLoaded: boolean;
  focusedRunId: string | null;
  /** Nodes were loaded, but every one is a type hidden by default. */
  allHidden?: boolean;
  onReload: () => void;
}

export function EmptyGraph({ loading, hasLoaded, focusedRunId, allHidden = false, onReload }: EmptyGraphProps) {
  if (loading || !hasLoaded) return <EmptyState icon={Network} title="Loading graph…" />;
  if (allHidden && !focusedRunId) {
    return <EmptyState icon={Network} title="No platform activity yet"
      hint="Ledger, security reference and trace nodes are hidden; turn them on above." />;
  }
  return (
    <EmptyState icon={Network}
      title={focusedRunId ? "No attributable topology for this workflow run." : "No graph entities yet"}
      hint={focusedRunId ? `Run ${focusedRunId} has no projected nodes or relationships.` : undefined}
      action={{ icon: RefreshCw, label: "Reload", onClick: onReload }} />
  );
}
