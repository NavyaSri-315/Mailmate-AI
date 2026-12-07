import { formatUtcDate } from "../../utils/dateFormat";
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

  return (
    <ModalBackdrop
      isOpen={Boolean(entry)}
      onClose={onClose}
      labelledBy="history-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="history-modal-title"
              className="text-lg font-semibold capitalize text-slate-900"
            >
              {entry.operation} Operation #{entry.id}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {formatUtcDate(entry.created_at)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <span className="text-xs font-medium text-slate-500">Operation</span>
            <p className="font-medium capitalize text-slate-900">
              {entry.operation}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">Created</span>
            <p className="text-slate-800">{formatUtcDate(entry.created_at)}</p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Input Text
              </span>
              <CopyButton text={entry.input_text} label="Copy Input" />
            </div>
            <p className="whitespace-pre-wrap text-sm text-slate-800">
              {entry.input_text}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                AI Output
              </span>
              <CopyButton text={formattedOutput} label="Copy Output" />
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap font-sans text-sm text-slate-800">
              {formattedOutput}
            </pre>
          </div>

          {entry.metadata_json && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Metadata
              </span>
              <p className="mt-1 font-mono text-xs text-slate-700">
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
              className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
            >
              Delete Entry
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
