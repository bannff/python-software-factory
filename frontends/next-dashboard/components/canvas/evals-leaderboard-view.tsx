"use client";

import { useWorkbenchContext } from "@/lib/workbench-context";
import { EvalsFocusedRun } from "./evals-focused-run";
import { EvalsLeaderboardAggregate } from "./evals-leaderboard-aggregate";

export default function EvalsLeaderboardView() {
  const workbench = useWorkbenchContext();
  if (workbench.focusedRunId) {
    return <EvalsFocusedRun runId={workbench.focusedRunId} onClear={workbench.clearRunFocus} />;
  }
  return <EvalsLeaderboardAggregate />;
}
