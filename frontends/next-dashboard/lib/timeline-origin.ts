import type { TimelineEntry } from "@/lib/types";

/** Who caused a tool call: a workflow run, an agent, or a direct MCP client (the dashboard). */
export type EntryOrigin = "workflow" | "agent" | "direct";

const ORIGINS: ReadonlySet<string> = new Set<EntryOrigin>(["workflow", "agent", "direct"]);

export function parseOrigin(value: unknown): EntryOrigin | undefined {
  return typeof value === "string" && ORIGINS.has(value) ? (value as EntryOrigin) : undefined;
}

/** Rows stored before origins existed have none; they are unknown, not dashboard reads. */
export function hideDirectReads(entries: TimelineEntry[]): TimelineEntry[] {
  return entries.filter((entry) => entry.origin !== "direct");
}
