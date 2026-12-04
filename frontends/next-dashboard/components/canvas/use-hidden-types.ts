"use client";

import { useCallback, useState } from "react";

/**
 * Types that sit in the same graph but are not platform activity: the
 * blockchain ledger, the security reference taxonomy, and agent-trace
 * scaffolding (an unnamed Trace root, per-loop AgentCycle). A broad load hides
 * them so runs, learnings and findings are what you see; their chips stay so
 * one click brings them back.
 */
export const BACKGROUND_TYPES: readonly string[] = [
  "Transaction", "Wallet", "Block", "CWECategory", "OCSFCategory", "OCSFEventClass",
  "Trace", "AgentCycle",
];

const background = () => new Set(BACKGROUND_TYPES);

export function useHiddenTypes() {
  const [hiddenTypes, setHiddenTypes] = useState<Set<string>>(background);

  /** A load of one explicit type shows everything; a broad load hides the background again. */
  const resetHidden = useCallback((explicitType?: string) => {
    setHiddenTypes(explicitType ? new Set() : background());
  }, []);

  const toggleType = useCallback((type: string) => {
    setHiddenTypes((previous) => {
      const next = new Set(previous);
      if (next.has(type)) next.delete(type); else next.add(type);
      return next;
    });
  }, []);

  return { hiddenTypes, resetHidden, toggleType };
}
