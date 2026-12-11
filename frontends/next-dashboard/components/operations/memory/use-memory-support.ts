"use client";

import { useEffect, useState } from "react";
import { callTool } from "@/lib/api";
import { unwrapToolData } from "@/lib/tool-result-data";

/** What the active memory backend can do with one memory. */
export interface MemorySupport {
  correct: boolean;
  recallPath: boolean;
  history: boolean;
}

const NONE: MemorySupport = { correct: false, recallPath: false, history: false };

/**
 * Everything stays off until the backend says yes, so no row offers an action
 * that would fail or open on "nothing to inspect".
 */
export function useMemorySupport(): MemorySupport {
  const [support, setSupport] = useState(NONE);
  useEffect(() => {
    let live = true;
    callTool("memory_get_embedding_status", {}).then(
      (raw) => {
        const data = unwrapToolData(raw) as Record<string, unknown> | null;
        if (live) setSupport({
          correct: data?.supports_update === true,
          recallPath: data?.supports_recall_path === true,
          history: data?.supports_history === true,
        });
      },
      () => { if (live) setSupport(NONE); },
    );
    return () => { live = false; };
  }, []);
  return support;
}
