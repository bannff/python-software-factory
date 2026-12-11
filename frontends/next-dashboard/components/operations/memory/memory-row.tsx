"use client";

import { useState } from "react";
import { Check, GitBranch, History, Loader2, Pencil, Trash2, X } from "lucide-react";
import RecallInspectPanel from "./recall-inspect-panel";
import MemoryHistoryPanel from "./history-panel";
import { MEMORY_TYPE_LABELS, type MemoryRecord } from "./memory-types";

/** One memory: badges, content and delete, plus whichever of correction, recall inspection and history the backend supports. */
export default function MemoryRow({ memory, remove, correct, canInspect, canViewHistory }: {
  memory: MemoryRecord;
  remove: (memoryId: string) => Promise<boolean>;
  correct?: (memoryId: string, content: string) => Promise<string | null>;
  canInspect?: boolean;
  canViewHistory?: boolean;
}) {
  const [deleting, setDeleting] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [viewingHistory, setViewingHistory] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const onDelete = async () => {
    setDeleting(true);
    await remove(memory.id);
    setDeleting(false);
  };

  const startEdit = () => {
    setEditing(true);
    setDraft(memory.content);
    setSaveError(null);
  };

  const cancelEdit = () => {
    setEditing(false);
    setDraft("");
    setSaveError(null);
  };

  const saveEdit = async () => {
    setSaving(true);
    if (!correct) return;
    const failure = await correct(memory.id, draft);
    setSaving(false);
    if (failure) {
      setSaveError(failure);
      return;
    }
    cancelEdit();
  };

  return (
    <li role="listitem" className="rounded-lg border border-border/60 bg-card/30 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-violet-300">{MEMORY_TYPE_LABELS[memory.memoryType]}</span>
            {memory.category !== "custom" && <span>{memory.category}</span>}
            {typeof memory.metadata.scope === "string" && (
              <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-sky-300">{memory.metadata.scope}</span>
            )}
            {typeof memory.metadata.agent === "string" && (
              <span>· {memory.metadata.agent}</span>
            )}
            {memory.createdAt && <span>{new Date(memory.createdAt).toLocaleString()}</span>}
            {memory.updatedAt && <span>· edited {new Date(memory.updatedAt).toLocaleString()}</span>}
          </div>
          {editing ? (
            <div className="mt-1.5">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-label={`Edit memory ${memory.id}`}
                rows={3}
                className="w-full rounded-lg border border-violet-400/50 bg-background p-2 text-sm outline-none focus:border-violet-400"
              />
              {saveError && <p className="mt-1 text-xs text-destructive">{saveError}</p>}
            </div>
          ) : (
            <p className="mt-1.5 text-sm">{memory.content}</p>
          )}
        </div>
        <div className="flex shrink-0 gap-1.5">
          {editing ? (
            <>
              <button
                type="button"
                onClick={saveEdit}
                disabled={saving || !draft.trim()}
                aria-label={`Save correction for memory ${memory.id}`}
                className="rounded-md border border-border/60 p-1.5 text-muted-foreground transition-colors hover:border-emerald-400/50 hover:text-emerald-300 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                aria-label={`Cancel editing memory ${memory.id}`}
                className="rounded-md border border-border/60 p-1.5 text-muted-foreground transition-colors hover:bg-muted/50 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              {correct && (
                <button
                  type="button"
                  onClick={startEdit}
                  aria-label={`Edit memory ${memory.id}`}
                  className="rounded-md border border-border/60 p-1.5 text-muted-foreground transition-colors hover:border-violet-400/50 hover:text-violet-300"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              {canInspect && (
                <button
                  type="button"
                  onClick={() => setInspecting((v) => !v)}
                  aria-label={`Inspect recall for memory ${memory.id}`}
                  aria-pressed={inspecting}
                  className="rounded-md border border-border/60 p-1.5 text-muted-foreground transition-colors hover:border-violet-400/50 hover:text-violet-300"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                </button>
              )}
              {canViewHistory && (
                <button
                  type="button"
                  onClick={() => setViewingHistory((v) => !v)}
                  aria-label={`View history for memory ${memory.id}`}
                  aria-pressed={viewingHistory}
                  className="rounded-md border border-border/60 p-1.5 text-muted-foreground transition-colors hover:border-sky-400/50 hover:text-sky-300"
                >
                  <History className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onDelete}
                disabled={deleting}
                aria-label={`Delete memory ${memory.id}`}
                className="rounded-md border border-border/60 p-1.5 text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive disabled:opacity-50"
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              </button>
            </>
          )}
        </div>
      </div>
      {inspecting && (
        <RecallInspectPanel memoryId={memory.id} onClose={() => setInspecting(false)} />
      )}
      {viewingHistory && (
        <MemoryHistoryPanel memoryId={memory.id} onClose={() => setViewingHistory(false)} />
      )}
    </li>
  );
}
