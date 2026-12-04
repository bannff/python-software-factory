"use client";

import { Boxes, Coins, GitBranch, MessageSquare, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type EntityKind = "run" | "brick" | "tx" | "session";

const KIND: Record<EntityKind, { icon: LucideIcon; name: string; style: string; mono: boolean }> = {
  run: { icon: GitBranch, name: "Run", mono: true, style: "bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300" },
  brick: { icon: Boxes, name: "Brick", mono: false, style: "bg-violet-500/15 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300" },
  tx: { icon: Coins, name: "Transaction", mono: true, style: "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" },
  session: { icon: MessageSquare, name: "Session", mono: true, style: "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" },
};

export interface EntityChipProps {
  kind: EntityKind;
  value: string;
  onClick?: (e: React.MouseEvent) => void;
}

/** Brick codes are snake_case identifiers; people read them as words. */
const display = (kind: EntityKind, value: string) => (kind === "brick" ? value.replace(/[_.]+/g, " ") : value);

export function EntityChip({ kind, value, onClick }: EntityChipProps) {
  const { icon: Icon, name, style, mono } = KIND[kind];
  const className = cn(
    "inline-flex max-w-[9rem] shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium",
    mono && "font-mono",
    style,
  );
  const body = (
    <>
      <Icon className="h-2.5 w-2.5 shrink-0" aria-hidden />
      <span className="truncate">{display(kind, value)}</span>
    </>
  );

  if (!onClick) {
    return <span aria-label={`${kind} ${value}`} title={`${name}: ${value}`} className={className}>{body}</span>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Filter by ${kind} ${value}`}
      title={`${name}: ${value}`}
      className={cn(
        className,
        "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60",
        "hover:brightness-125 cursor-pointer",
      )}
    >
      {body}
    </button>
  );
}
