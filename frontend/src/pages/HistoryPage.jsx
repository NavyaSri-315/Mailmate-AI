import { useState } from "react";
import AlertBanner from "../components/common/AlertBanner";
import Pagination from "../components/common/Pagination";
import HistoryDetailModal from "../components/history/HistoryDetailModal";
import { useHistory } from "../hooks/useHistory";
import { formatUtcDate } from "../utils/dateFormat";

const OP_BADGE = {
  generate: "bg-indigo-50 text-indigo-700",
  rewrite: "bg-sky-50 text-sky-700",
  summarize: "bg-amber-50 text-amber-700",
  improve: "bg-emerald-50 text-emerald-700",
};

export default function HistoryPage() {
  const {
    items,
    totalCount,
    skip,
    limit,
    draftIdFilter,
    isLoading,
    error,
    setError,
    fetchHistory,
    applyDraftFilter,
    clearFilter,
  } = useHistory({ limit: 10 });

  const [draftInput, setDraftInput] = useState("");
  const [filterError, setFilterError] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    const trimmed = draftInput.trim();
    if (!trimmed) {
      setFilterError("");
      clearFilter();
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

  const handleClear = () => {
    setDraftInput("");
    setFilterError("");
    clearFilter();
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
          onSubmit={handleFilterSubmit}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            inputMode="numeric"
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            placeholder="Filter by Draft ID..."
            aria-label="Filter by Draft ID"
            className="w-44 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            Filter
          </button>
          {draftIdFilter !== undefined && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear
            </button>
          )}
        </form>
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

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <span className="h-7 w-7 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
            <p className="text-sm text-slate-600">Loading history...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              {draftIdFilter !== undefined
                ? `No history entries found for Draft #${draftIdFilter}`
                : "No AI operations recorded yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Completed Generate, Rewrite, Summarize, and Improve runs appear
              here automatically.
            </p>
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
                    {entry.input_text}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {entry.draft_id ? `Draft #${entry.draft_id}` : "Standalone"} ·{" "}
                      {entry.model_used}
                    </span>
                    <span className="font-medium text-indigo-600">Inspect</span>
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
                    <th className="py-3 pr-4">Input Preview</th>
                    <th className="py-3 pr-4">Draft</th>
                    <th className="py-3 pr-4">Model</th>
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
                          {entry.input_text}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        {entry.draft_id ? `Draft #${entry.draft_id}` : "Standalone"}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        {entry.model_used}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-500">
                        {formatUtcDate(entry.created_at)}
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedEntry(entry)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Inspect
                        </button>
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
              onPageChange={(nextSkip) => fetchHistory(nextSkip, draftIdFilter)}
            />
          </div>
        )}
      </section>

      <HistoryDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
      />
    </div>
  );
}
