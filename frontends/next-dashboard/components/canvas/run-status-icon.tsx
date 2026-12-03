import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** A run's outcome at a glance: green done, red failed, blue running, muted otherwise. */
export function RunStatusIcon({ status }: { status: string }) {
  if (["completed", "succeeded"].includes(status)) return <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" aria-hidden />;
  if (status === "failed") return <XCircle className="h-3 w-3 shrink-0 text-red-400" aria-hidden />;
  return <Circle className={cn("h-2.5 w-2.5 shrink-0 fill-current", status === "running" ? "text-sky-400" : "text-muted-foreground/50")} aria-hidden />;
}
