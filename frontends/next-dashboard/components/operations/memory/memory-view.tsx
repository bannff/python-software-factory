"use client";

import AddMemoryCard from "./add-memory-card";
import { BrainCircuit, Loader2, RefreshCw } from "lucide-react";
import { useMemory } from "./use-memory";
import EmbeddingsCard from "./embeddings-card";
import BackupCard from "./backup-card";
import MemoryFilterBar from "./memory-filter-bar";
import MemoryRow from "./memory-row";
import { useMemorySupport } from "./use-memory-support";
import { MEMORY_TYPE_LABELS, type MemoryType } from "./memory-types";

/**
 * Memory browser (feature-map row 43 — read path, single correction, and
 * bulk delete of matched memories; row 49 Episodic search). Paged list,
 * text search, memory-type filter, a stats panel, inline correction, and
 * bulk delete over the current filter — all backed by real tools
 * (``memory_list``/``memory_retrieve``/``memory_stats``/``memory_update``/
 * ``memory_bulk_preview``/``memory_bulk_delete``) regardless of which
 * storage backend is active. The memories come first; the embeddings and
 * backup cards sit below them.
 */
export default function MemoryView() {
  const {
    memories, stats, loading, error, query, typeFilter, scopeFilter,
    search, filterByType, filterByScope, remove, correct,
    previewBulkDelete, bulkDelete, refresh,
  } = useMemory();
  const support = useMemorySupport();
  return (
    <section className="mx-auto flex min-h-full w-full max-w-7xl flex-col gap-5 p-6" aria-labelledby="memory-title">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-violet-400">Memory</p>
          <h1 id="memory-title" className="mt-1 text-2xl font-semibold tracking-tight">Memory Browser</h1>
          <p className="mt-1 text-sm text-muted-foreground">Facts, rules and experiences Companion X has stored for you.</p>
        </div>
        <button type="button" onClick={refresh} aria-label="Refresh memory" className="rounded-lg border border-border/60 p-2 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </header>

      {stats && (
        <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4" aria-label="Memory statistics">
          <div className="rounded-lg border border-border/60 bg-card/30 p-3">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-lg font-semibold">{stats.totalMemories}</p>
          </div>
          {Object.entries(stats.byType).map(([type, count]) => (
            <div key={type} className="rounded-lg border border-border/60 bg-card/30 p-3">
              <p className="text-xs text-muted-foreground">{MEMORY_TYPE_LABELS[type as MemoryType] ?? type}</p>
              <p className="text-lg font-semibold">{count}</p>
            </div>
          ))}
        </div>
      )}

      <AddMemoryCard onSaved={refresh} />

      <MemoryFilterBar query={query} typeFilter={typeFilter} scopeFilter={scopeFilter}
        search={search} filterByType={filterByType} filterByScope={filterByScope}
        previewBulkDelete={previewBulkDelete} bulkDelete={bulkDelete} />

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <span>Memory unavailable right now.</span>
          <button type="button" onClick={refresh} className="rounded-md border border-border/60 px-3 py-1.5 text-xs hover:bg-muted/50">Retry</button>
        </div>
      )}

      {loading && memories.length === 0 && !error && (
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading memory…
        </div>
      )}

      {!loading && !error && memories.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border/60 p-10 text-center">
          <BrainCircuit className="h-8 w-8 text-violet-400/70" />
          <h2 className="mt-3 font-medium">{query ? "No matches" : "No memories yet"}</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {query ? "Try a different search or clear the filter." : "As Companion X learns things about you, they'll show up here. You can also add one above."}
          </p>
        </div>
      )}

      {!error && memories.length > 0 && (
        <ul className="flex flex-col gap-2" role="list" aria-label="Memories">
          {memories.map((memory) => (
            <MemoryRow key={memory.id} memory={memory} remove={remove} correct={support.correct ? correct : undefined}
              canInspect={support.recallPath} canViewHistory={support.history} />
          ))}
        </ul>
      )}

      <EmbeddingsCard />
      <BackupCard />
    </section>
  );
}
