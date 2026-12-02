"use client";

import { useMemo, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { MutationRefreshContext } from "./refresh-context";

/** Server-driven views fetch once on mount; remounting on demand refetches all of them. A successful mutation refetches summaries via the context without remounting. */
export function Refreshable({ label, children }: { label: string; children: ReactNode }) {
  const [generation, setGeneration] = useState(0);
  const [version, setVersion] = useState(0);
  const mutation = useMemo(() => ({ version, notify: () => setVersion((v) => v + 1) }), [version]);
  return (
    <div>
      {/* Its own row: floating it over the content covered each page's first action. */}
      <div className="flex justify-end px-3 pt-1">
        <button type="button" aria-label={`Refresh ${label}`} title={`Refresh ${label}`}
          onClick={() => setGeneration((g) => g + 1)}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
      <MutationRefreshContext.Provider value={mutation}><div key={generation}>{children}</div></MutationRefreshContext.Provider>
    </div>
  );
}
