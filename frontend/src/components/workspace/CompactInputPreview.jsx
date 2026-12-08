import { getOperationTheme } from "../../utils/operationTheme";
import { formatCompactInputPreview } from "../../utils/workspaceLayout";

export default function CompactInputPreview({
  operation,
  originalInput,
  onOpenModal,
  onEditInput,
}) {
  const theme = getOperationTheme(operation);
  const label = operation === "generate" ? "Original Prompt" : "Original Email";
  const preview = formatCompactInputPreview(originalInput);

  return (
    <div
      data-testid="compact-input-preview"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 shadow-xs transition-colors duration-150"
    >
      <button
        type="button"
        onClick={onOpenModal}
        className="flex min-w-0 flex-1 items-center gap-3 text-left transition-opacity hover:opacity-80 focus:outline-none"
      >
        <span
          className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${theme.badge}`}
        >
          {label}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-ink-muted">
          {preview || "No input"}
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${theme.darkText}`}
        >
          View full
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M3 4.25A1.25 1.25 0 0 1 4.25 3h4.5a.75.75 0 0 1 0 1.5H5.56l3.72 3.72a.75.75 0 1 1-1.06 1.06L4.5 5.56v3.19a.75.75 0 0 1-1.5 0v-4.5Zm14 11.5A1.25 1.25 0 0 1 15.75 17h-4.5a.75.75 0 0 1 0-1.5h3.19l-3.72-3.72a.75.75 0 1 1 1.06-1.06l3.72 3.72v-3.19a.75.75 0 0 1 1.5 0v4.5Z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      </button>

      <button
        type="button"
        onClick={onEditInput}
        className={`shrink-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted ${theme.focusRing}`}
      >
        Edit Input
      </button>
    </div>
  );
}
