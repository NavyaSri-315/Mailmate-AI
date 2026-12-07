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

const OP_BADGE = {
  generate: "bg-indigo-50 text-indigo-700",
  rewrite: "bg-sky-50 text-sky-700",
  summarize: "bg-amber-50 text-amber-700",
  improve: "bg-emerald-50 text-emerald-700",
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
    applyDraftFilter,
    clearDraftFilter,
    resetAllFilters,
    deleteHistory,
  } = useHistory({ pageSize: 10 });

  const [draftInput, setDraftInput] = useState("");
  const [filterError, setFilterError] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleDraftFilterSubmit = (e) => {
    e.preventDefault();
    const trimmed = draftInput.trim();
    if (!trimmed) {
      setFilterError("");
      clearDraftFilter();
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setFilterError("Draft ID must be a positive integer.");
      return;
    }
    setFilterError("");
    applyDraftFilter(parsed);
  };

  const handleResetAll = () => {
    setDraftInput("");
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Operation History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Read-only audit log of completed AI email operations.
          </p>
        </div>

        <form
          onSubmit={handleDraftFilterSubmit}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            inputMode="numeric"
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            placeholder="Filter by Draft ID..."
            aria-label="Filter by Draft ID"
            className="w-40 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Search, Operation Tabs, and Date Filters */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <input
              type="search"
              value={filters.searchQuery}
              onChange={(e) => updateFilter("searchQuery", e.target.value)}
              placeholder="Search history by subject or email content..."
              aria-label="Search history by subject or email content"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by date range"
              value={filters.dateRange}
              onChange={(e) => updateFilter("dateRange", e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {filters.dateRange === "custom" && (
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="history-start-date"
                className="text-xs font-medium text-slate-600"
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
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="history-end-date"
                className="text-xs font-medium text-slate-600"
              >
                To
              </label>
              <input
                id="history-end-date"
                type="date"
                value={filters.customEndDate}
                onChange={(e) => updateFilter("customEndDate", e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Filter history by operation"
          className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3"
        >
          {HISTORY_OPERATION_TABS.map((tab) => {
            const isActive = filters.operation === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => updateFilter("operation", tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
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

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <span className="h-7 w-7 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
            <p className="text-sm text-slate-600">Loading history...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              {hasActiveFilters
                ? "No matching history entries found"
                : "No AI operations recorded yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {hasActiveFilters
                ? `No entries matched your current filters (${rawCount} total recorded).`
                : "Completed Generate, Summarize, and Improve runs appear here automatically."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAll}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-indigo-300 hover:bg-slate-50/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        OP_BADGE[entry.operation] ||
                        "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {entry.operation}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatUtcDate(entry.created_at)}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-800">
                    {getEntryPreview(entry)}
                  </p>
                  <div
                    className="mt-2 flex items-center justify-end gap-2 text-xs text-slate-500"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(entry)}
                      className="font-medium text-indigo-600"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(entry)}
                      className="font-medium text-rose-600"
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
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="py-3 pr-4">Operation</th>
                    <th className="py-3 pr-4">Subject / Input Preview</th>
                    <th className="py-3 pr-4">Timestamp</th>
                    <th className="py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((entry) => (
                    <tr
                      key={entry.id}
                      onClick={() => setSelectedEntry(entry)}
                      className="cursor-pointer transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                            OP_BADGE[entry.operation] ||
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {entry.operation}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="line-clamp-1 max-w-md text-slate-800">
                          {getEntryPreview(entry)}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-500">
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
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(entry)}
                            className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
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
        message={`Are you sure you want to delete this ${
          deleteTarget?.operation || "AI"
        } history record (#${deleteTarget?.id})? This action cannot be undone.`}
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
