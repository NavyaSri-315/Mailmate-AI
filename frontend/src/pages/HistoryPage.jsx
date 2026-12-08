import { useState } from "react";
import AlertBanner from "../components/common/AlertBanner";
import ConfirmDialog from "../components/common/ConfirmDialog";
import Pagination from "../components/common/Pagination";
import HistoryDetailModal from "../components/history/HistoryDetailModal";
import { useHistory } from "../hooks/useHistory";
import { formatUtcDate } from "../utils/dateFormat";
import {
  extractSearchableHistoryText,
  HISTORY_DATE_FILTERS,
  HISTORY_OPERATION_TABS,
} from "../utils/historyFilters";
import { getOperationTheme, OPERATION_THEMES } from "../utils/operationTheme";

const OP_BADGE = {
  generate: OPERATION_THEMES.generate.badge,
  generate_template: OPERATION_THEMES.generate.badge,
  rewrite: "bg-surface-muted text-ink-muted",
  summarize: OPERATION_THEMES.summarize.badge,
  improve: OPERATION_THEMES.improve.badge,
};

function getEntryPreview(entry) {
  const { subjects } = extractSearchableHistoryText(entry);
  if (subjects.length > 0) {
    return `${subjects[0]} — ${entry.input_text}`;
  }
  return entry.input_text;
}

export default function HistoryPage() {
  const {
    items,
    totalCount,
    rawCount,
    skip,
    limit,
    filters,
    hasActiveFilters,
    isLoading,
    isDeleting,
    error,
    feedback,
    setError,
    setFeedback,
    setSkip,
    updateFilter,
    applyHistoryFilter,
    clearHistoryFilter,
    resetAllFilters,
    deleteHistory,
  } = useHistory({ pageSize: 10 });

  const [historyIdInput, setHistoryIdInput] = useState("");
  const [filterError, setFilterError] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleHistorySearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = historyIdInput.trim();
    if (!trimmed) {
      setFilterError("");
      clearHistoryFilter();
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setFilterError("History ID must be a positive integer.");
      return;
    }
    setFilterError("");
    applyHistoryFilter(parsed);
  };

  const handleResetAll = () => {
    setHistoryIdInput("");
    setFilterError("");
    resetAllFilters();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const deletedId = deleteTarget.id;
    const ok = await deleteHistory(deletedId);
    if (ok) {
      if (selectedEntry?.id === deletedId) {
        setSelectedEntry(null);
      }
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Operation History
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Read-only audit log of completed AI email operations.
          </p>
        </div>

        <form
          onSubmit={handleHistorySearchSubmit}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            inputMode="numeric"
            value={historyIdInput}
            onChange={(e) => setHistoryIdInput(e.target.value)}
            placeholder="Search by History ID..."
            aria-label="Search by History ID"
            className="w-40 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg bg-ink px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-ink/90 disabled:opacity-60"
          >
            Search
          </button>
        </form>
      </div>

      {/* Search, Operation Tabs, and Date Filters */}
      <div className="space-y-4 rounded-lg border border-line bg-surface p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <input
              type="search"
              value={filters.searchQuery}
              onChange={(e) => updateFilter("searchQuery", e.target.value)}
              placeholder="Search history by subject or email content..."
              aria-label="Search history by subject or email content"
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by date range"
              value={filters.dateRange}
              onChange={(e) => updateFilter("dateRange", e.target.value)}
              className="rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              {HISTORY_DATE_FILTERS.map((df) => (
                <option key={df.id} value={df.id}>
                  {df.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAll}
                className="rounded-lg border border-line bg-surface-muted px-3 py-2 text-xs font-medium text-ink hover:bg-line/40"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {filters.dateRange === "custom" && (
          <div className="flex flex-wrap items-center gap-3 border-t border-line/60 pt-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="history-start-date"
                className="text-xs font-medium text-ink-muted"
              >
                From
              </label>
              <input
                id="history-start-date"
                type="date"
                value={filters.customStartDate}
                onChange={(e) =>
                  updateFilter("customStartDate", e.target.value)
                }
                className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="history-end-date"
                className="text-xs font-medium text-ink-muted"
              >
                To
              </label>
              <input
                id="history-end-date"
                type="date"
                value={filters.customEndDate}
                onChange={(e) => updateFilter("customEndDate", e.target.value)}
                className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Filter history by operation"
          className="flex flex-wrap gap-1.5 border-t border-line/60 pt-3"
        >
          {HISTORY_OPERATION_TABS.map((tab) => {
            const isActive = filters.operation === tab.id;
            const tabTheme =
              tab.id !== "all" ? getOperationTheme(tab.id) : null;
            const activeClass = tabTheme
              ? tabTheme.historyTabActive
              : "bg-accent text-white";
            const inactiveClass = tabTheme
              ? tabTheme.historyTabInactive
              : "bg-surface-muted text-ink hover:bg-line/50";
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => updateFilter("operation", tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${isActive ? activeClass : inactiveClass
                  }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {filterError && (
        <AlertBanner
          type="error"
          message={filterError}
          onDismiss={() => setFilterError("")}
        />
      )}
      <AlertBanner
        type="error"
        message={error}
        onDismiss={() => setError("")}
      />
      <AlertBanner
        type="success"
        message={feedback}
        onDismiss={() => setFeedback("")}
      />

      <section className="rounded-lg border border-line bg-surface p-5 shadow-xs">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <span className="h-7 w-7 animate-spin rounded-full border-3 border-accent-soft border-t-accent" />
            <p className="text-sm text-ink-muted">Loading history...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line bg-surface-muted/70 p-10 text-center">
            <p className="text-sm font-medium text-ink">
              {hasActiveFilters
                ? "No matching history entries found"
                : "No AI operations recorded yet"}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {hasActiveFilters
                ? `No entries matched your current filters (${rawCount} total recorded).`
                : "Completed Generate, Summarize, and Improve runs appear here automatically."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAll}
                className="mt-4 rounded-lg border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Mobile card layout */}
            <div className="space-y-3 md:hidden">
              {items.map((entry) => (
                <div
                  key={entry.id}
                  onClick={() => setSelectedEntry(entry)}
                  className="cursor-pointer rounded-lg border border-line bg-surface p-4 transition-colors hover:border-accent/40 hover:bg-surface-muted/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-medium capitalize ${OP_BADGE[entry.operation] ||
                        "bg-surface-muted text-ink-muted"
                        }`}
                    >
                      {entry.operation}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {formatUtcDate(entry.created_at)}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-ink">
                    {getEntryPreview(entry)}
                  </p>
                  <div
                    className="mt-2 flex items-center justify-end gap-2 text-xs text-ink-muted"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(entry)}
                      className={`font-medium ${getOperationTheme(entry.operation).darkText}`}
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(entry)}
                      className="font-medium text-danger"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table layout */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    <th className="py-3 pr-4">Operation</th>
                    <th className="py-3 pr-4">Subject / Input Preview</th>
                    <th className="py-3 pr-4">Timestamp</th>
                    <th className="py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {items.map((entry) => (
                    <tr
                      key={entry.id}
                      onClick={() => setSelectedEntry(entry)}
                      className="cursor-pointer transition-colors hover:bg-surface-muted/70"
                    >
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-medium capitalize ${OP_BADGE[entry.operation] ||
                            "bg-surface-muted text-ink-muted"
                            }`}
                        >
                          {entry.operation}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="line-clamp-1 max-w-md text-ink">
                          {getEntryPreview(entry)}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-ink-muted">
                        {formatUtcDate(entry.created_at)}
                      </td>
                      <td
                        className="py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedEntry(entry)}
                            className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(entry)}
                            className="rounded-md border border-danger/30 bg-surface px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger-soft"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              skip={skip}
              limit={limit}
              totalCount={totalCount}
              isLoading={isLoading}
              onPageChange={setSkip}
            />
          </div>
        )}
      </section>

      <HistoryDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onRequestDelete={(entry) => setDeleteTarget(entry)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete History Entry"
        message={`Are you sure you want to delete this ${deleteTarget?.operation || "AI"
          } history record (#${deleteTarget?.id})? This action cannot be undone.`}
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
