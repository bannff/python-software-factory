"use client";

import { useModelCatalog } from "@/lib/hooks/use-model-catalog";
import { effectiveLabel } from "@/lib/model-catalog";

/** The model a session runs, as the pickers name it; the stored selector stays on hover
 * and is shown as is when the catalog can't resolve it. */
export function SessionModelField({ selector }: { selector: string }) {
  const { models } = useModelCatalog({ include: [selector] });
  const name = effectiveLabel(models, selector)?.model ?? selector;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <dt className="shrink-0 text-muted-foreground/60">Model</dt>
      <dd className="m-0 min-w-0 flex-1 truncate font-medium text-foreground/90" title={selector}>{name || "—"}</dd>
    </div>
  );
}
