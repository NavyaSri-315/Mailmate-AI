export default function Pagination({
  skip,
  limit,
  totalCount,
  isLoading,
  onPageChange,
}) {
  if (totalCount === 0) return null;

  const start = skip + 1;
  const end = Math.min(skip + limit, totalCount);
  const hasPrev = skip > 0;
  const hasNext = skip + limit < totalCount;

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line pt-4 sm:flex-row">
      <p className="text-xs text-ink-muted">
        Showing <span className="font-medium text-ink">{start}</span>–
        <span className="font-medium text-ink">{end}</span> of{" "}
        <span className="font-medium text-ink">{totalCount}</span>
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!hasPrev || isLoading}
          onClick={() => onPageChange(Math.max(0, skip - limit))}
          className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={!hasNext || isLoading}
          onClick={() => onPageChange(skip + limit)}
          className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
