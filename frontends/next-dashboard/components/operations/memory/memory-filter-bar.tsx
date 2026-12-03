"use client";

import { useState, type ChangeEvent } from "react";
import { Loader2, Search, Trash2 } from "lucide-react";
import type { MemoryScopeFilter, MemoryType } from "./memory-types";

const TYPE_OPTIONS: Array<{ value: MemoryType | "all"; label: string }> = [
  { value: "all", label: "All types" },
  { value: "short_term", label: "Short-term" },
  { value: "long_term", label: "Long-term" },
  { value: "episodic", label: "Episodic" },
];

const SCOPE_OPTIONS: Array<{ value: MemoryScopeFilter; label: string }> = [
  { value: "own", label: "Own + shared" },
  { value: "shared", label: "Shared only" },
];

/**
 * Search, type and scope filters, plus bulk delete over whatever they match.
 * Bulk delete is preview-then-confirm and deletes matches only: there is no
 * bulk content edit by design (owner ruling; the curator owns bulk correction).
 */
export default function MemoryFilterBar({
  query, typeFilter, scopeFilter, search, filterByType, filterByScope, previewBulkDelete, bulkDelete,
}: {
  query: string; typeFilter: MemoryType | "all"; scopeFilter: MemoryScopeFilter;
  search: (query: string) => void; filterByType: (type: MemoryType | "all") => void;
  filterByScope: (scope: MemoryScopeFilter) => void;
  previewBulkDelete: () => Promise<{ count: number; error: string | null }>;
  bulkDelete: () => Promise<string | null>;
}) {
  const [bulkPreview, setBulkPreview] = useState<{ count: number } | null>(null);
  const [bulkPreviewing, setBulkPreviewing] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);

  const onSearchChange = (event: ChangeEvent<HTMLInputElement>) => search(event.target.value);
  const onTypeChange = (event: ChangeEvent<HTMLSelectElement>) => filterByType(event.target.value as MemoryType | "all");
  const onScopeChange = (event: ChangeEvent<HTMLSelectElement>) => filterByScope(event.target.value as MemoryScopeFilter);

  const armBulkDelete = async () => {
    setBulkPreviewing(true);
    setBulkError(null);
    setBulkNotice(null);
    const result = await previewBulkDelete();
    setBulkPreviewing(false);
    if (result.error) {
      setBulkError(result.error);
      return;
    }
    setBulkPreview({ count: result.count });
  };

  const cancelBulkDelete = () => {
    setBulkPreview(null);
    setBulkError(null);
  };

  const confirmBulkDelete = async () => {
    setBulkDeleting(true);
    const failure = await bulkDelete();
    setBulkDeleting(false);
    if (failure) {
      setBulkError(failure);
      return;
    }
    setBulkNotice(`Deleted ${bulkPreview?.count ?? 0} matching memories.`);
    setBulkPreview(null);
  };

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={onSearchChange}
            placeholder="Search memory…"
            aria-label="Search memory"
            className="w-full rounded-lg border border-border/60 bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-violet-400/60"
          />
        </div>
        <select
          value={typeFilter}
          onChange={onTypeChange}
          aria-label="Filter by memory type"
          className="rounded-lg border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-violet-400/60"
        >
          {TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select
          value={scopeFilter}
          onChange={onScopeChange}
          aria-label="Filter by memory scope"
          className="rounded-lg border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-violet-400/60"
        >
          {SCOPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        {!bulkPreview && (
          <button
            type="button"
            onClick={armBulkDelete}
            disabled={bulkPreviewing}
            className="flex items-center gap-1.5 rounded-lg border border-border/60 px-3 py-2 text-xs text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive disabled:opacity-50"
          >
            {bulkPreviewing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} Delete matching…
          </button>
        )}
      </div>

      {bulkPreview && (
        <div role="alertdialog" aria-label="Confirm bulk delete" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <span>
            This will delete <strong>{bulkPreview.count}</strong> memor{bulkPreview.count === 1 ? "y" : "ies"} matching the current search and filters.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={confirmBulkDelete}
              disabled={bulkDeleting || bulkPreview.count === 0}
              className="rounded-md border border-destructive/40 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10 disabled:opacity-50"
            >
              {bulkDeleting ? "Deleting…" : `Delete ${bulkPreview.count}`}
            </button>
            <button type="button" onClick={cancelBulkDelete} disabled={bulkDeleting} className="rounded-md border border-border/60 px-3 py-1.5 text-xs hover:bg-muted/50 disabled:opacity-50">
              Cancel
            </button>
          </div>
        </div>
      )}
      {bulkError && <p role="alert" className="text-xs text-destructive">{bulkError}</p>}
      {bulkNotice && !bulkError && <p className="text-xs text-muted-foreground">{bulkNotice}</p>}
    </>
  );
}
