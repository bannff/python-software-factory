"use client";

import { useState } from "react";
import { ChevronDown, FileText, Loader2, Trash2 } from "lucide-react";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { cn } from "@/lib/utils";
import type { KnowledgeDocument } from "./knowledge-types";

type Loaded = { state: "loading" } | { state: "done"; text: string | null };

const ICON_BUTTON = "shrink-0 rounded-md border border-border/60 p-1.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground disabled:opacity-50";

/** One document: its name, a search excerpt when there is one, and its full text on demand. */
export function KnowledgeRow({ document, getDocument, onDelete, deleting }: {
  document: KnowledgeDocument;
  getDocument: (documentId: string) => Promise<KnowledgeDocument | null>;
  onDelete: () => void;
  deleting: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const toggle = async () => {
    setOpen(!open);
    if (open || loaded) return;
    setLoaded({ state: "loading" });
    const full = await getDocument(document.id);
    setLoaded({ state: "done", text: full ? full.content ?? "" : null });
  };

  return (
    <li role="listitem" className="rounded-lg border border-border/60 bg-card/30 p-3">
      <div className="flex items-center gap-2 text-xs">
        <FileText className="h-3.5 w-3.5 shrink-0 text-violet-400/80" aria-hidden />
        <span className="truncate text-sm font-medium">{document.source || "Untitled document"}</span>
        <span title={document.id} className="font-mono text-[10px] text-muted-foreground/60">{document.id.slice(0, 8)}</span>
        {document.score !== undefined && <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-violet-300">{(document.score * 100).toFixed(0)}% match</span>}
        <span className="flex-1" />
        <button type="button" onClick={() => void toggle()} aria-expanded={open}
          aria-label={`${open ? "Hide" : "Show"} document ${document.id}`} title={open ? "Hide" : "Read"} className={ICON_BUTTON}>
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
        <ConfirmDelete label={`Delete document ${document.id}`} onConfirm={onDelete} disabled={deleting}
          className={cn(ICON_BUTTON, "hover:border-destructive/40 hover:text-destructive")}>
          {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
        </ConfirmDelete>
      </div>
      {!open && document.content && <p className="mt-1.5 line-clamp-3 text-sm text-muted-foreground">{document.content}</p>}
      {open && <DocumentText loaded={loaded} />}
    </li>
  );
}

function DocumentText({ loaded }: { loaded: Loaded | null }) {
  if (!loaded || loaded.state === "loading") {
    return <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading document…</p>;
  }
  if (loaded.text === null) return <p className="mt-2 text-xs text-muted-foreground">This document couldn’t be read right now.</p>;
  if (!loaded.text) return <p className="mt-2 text-xs text-muted-foreground">This document has no text.</p>;
  return <p className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-md bg-muted/30 p-3 text-sm">{loaded.text}</p>;
}
