"use client";

import { useEffect, useState } from "react";
import { callTool } from "@/lib/api";
import { unwrapToolData } from "@/lib/tool-result-data";

/**
 * Whether the active memory backend can correct a memory in place. Stays false
 * until the backend says yes, so Edit is never offered where Save would fail
 * (neo4j has no update today).
 */
export function useCanCorrect(): boolean {
  const [canCorrect, setCanCorrect] = useState(false);
  useEffect(() => {
    let live = true;
    callTool("memory_get_embedding_status", {}).then(
      (raw) => {
        const data = unwrapToolData(raw) as { supports_update?: unknown } | null;
        if (live) setCanCorrect(data?.supports_update === true);
      },
      () => { if (live) setCanCorrect(false); },
    );
    return () => { live = false; };
  }, []);
  return canCorrect;
}
