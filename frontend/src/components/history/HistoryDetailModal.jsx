import { formatUtcDate } from "../../utils/dateFormat";
import { getOperationTheme } from "../../utils/operationTheme";
import ModalBackdrop from "../common/ModalBackdrop";
import CopyButton from "../CopyButton";

function formatOutputText(rawOutput) {
  if (!rawOutput) return "";
  try {
    const parsed = JSON.parse(rawOutput);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return rawOutput;
  }
}

export default function HistoryDetailModal({
  entry,
  onClose,
  onRequestDelete,
}) {
  if (!entry) return null;

  const formattedOutput = formatOutputText(entry.output_text);
  const opTheme = getOperationTheme(entry.operation);

  return (
    <ModalBackdrop
      isOpen={Boolean(entry)}
      onClose={onClose}
      labelledBy="history-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-line bg-surface p-6 shadow-md">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2
              id="history-modal-title"
              className="text-lg font-semibold capitalize text-ink"
            >
              {entry.operation} Operation #{entry.id}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {formatUtcDate(entry.created_at)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-line bg-surface-muted p-4 text-sm sm:grid-cols-2">
          <div>
            <span className="text-xs font-medium text-ink-muted">Operation</span>
            <p className="mt-1">
              <span
                className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-medium capitalize ${opTheme.badge}`}
              >
                {entry.operation}
              </span>
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-ink-muted">Created</span>
            <p className="text-ink">{formatUtcDate(entry.created_at)}</p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Input Text
              </span>
              <CopyButton text={entry.input_text} label="Copy Input" />
            </div>
            <p className="whitespace-pre-wrap text-sm text-ink">
              {entry.input_text}
            </p>
          </div>

          <div className="rounded-lg border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                AI Output
              </span>
              <CopyButton text={formattedOutput} label="Copy Output" />
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap font-sans text-sm text-ink">
              {formattedOutput}
            </pre>
          </div>

          {entry.metadata_json && (
            <div className="rounded-lg border border-line bg-surface-muted p-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Metadata
              </span>
              <p className="mt-1 font-mono text-xs text-ink-muted">
                {entry.metadata_json}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          {onRequestDelete ? (
            <button
              type="button"
              onClick={() => onRequestDelete(entry)}
              className="rounded-lg border border-danger/30 bg-surface px-4 py-2 text-sm font-medium text-danger hover:bg-danger-soft"
            >
              Delete Entry
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
          >
            Close
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
