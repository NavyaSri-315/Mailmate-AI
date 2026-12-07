import CopyButton from "../CopyButton";

function EmptyState({ operation }) {
  const hints = {
    generate: "Enter a prompt and tone to generate a subject line and body.",
    rewrite: "Paste an existing email and choose a tone to rewrite it.",
    summarize:
      "Paste an email or thread to extract a summary, key points, and action items.",
    improve:
      "Paste a draft to fix grammar, spelling, and clarity with a summary of changes.",
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
      <p className="text-sm font-medium text-slate-700">No output yet</p>
      <p className="mt-1 max-w-sm text-xs text-slate-500">{hints[operation]}</p>
    </div>
  );
}

function SuccessContent({
  result,
  editedResult,
  onEditResultField,
  isSavingDraft,
  savedDraft,
  saveDraftError,
  onSaveDraft,
}) {
  const { operation } = result;
  const data = editedResult || result.data;

  if (operation === "generate" || operation === "rewrite") {
    const fullEmail = data.subject
      ? `Subject: ${data.subject}\n\n${data.body}`
      : data.body;
    const canSaveDraft =
      operation === "generate" &&
      Boolean(data.subject?.trim()) &&
      Boolean(data.body?.trim());

    return (
      <div className="space-y-4">
        {(data.subject !== undefined && data.subject !== null) && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="result-subject"
                className="text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Subject (Editable)
              </label>
              <CopyButton text={data.subject} label="Copy Subject" />
            </div>
            <input
              id="result-subject"
              type="text"
              value={data.subject}
              onChange={(e) => onEditResultField("subject", e.target.value)}
              disabled={isSavingDraft}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="result-body"
              className="text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Email Body (Editable)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={data.body} label="Copy Body" />
              {data.subject && (
                <CopyButton text={fullEmail} label="Copy All" />
              )}
              {operation === "generate" && (
                <button
                  type="button"
                  onClick={onSaveDraft}
                  disabled={!canSaveDraft || isSavingDraft || Boolean(savedDraft)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSavingDraft && (
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  )}
                  {isSavingDraft
                    ? "Saving..."
                    : savedDraft
                      ? "Saved as Draft"
                      : "Save as Draft"}
                </button>
              )}
            </div>
          </div>
          <textarea
            id="result-body"
            rows={8}
            value={data.body}
            onChange={(e) => onEditResultField("body", e.target.value)}
            disabled={isSavingDraft}
            className="w-full rounded-md border border-slate-200 bg-slate-50/40 px-3 py-2 text-sm leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {savedDraft && (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
          >
            Saved to Drafts (Draft #{savedDraft.id}).
          </div>
        )}

        {saveDraftError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {saveDraftError}
          </div>
        )}
      </div>
    );
  }

  if (operation === "summarize") {
    const copyBundle = [
      `Summary:\n${data.summary}`,
      data.key_points?.length
        ? `\nKey Points:\n${data.key_points.map((p) => `- ${p}`).join("\n")}`
        : "",
      data.action_items?.length
        ? `\nAction Items:\n${data.action_items.map((a) => `- ${a}`).join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Summary
            </span>
            <CopyButton text={copyBundle} label="Copy Summary" />
          </div>
          <p className="text-sm leading-relaxed text-slate-800">
            {data.summary}
          </p>
        </div>

        {data.key_points?.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Key Points
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-800">
              {data.key_points.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </div>
        )}

        {data.action_items?.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Action Items
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-800">
              {data.action_items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Improved Email
          </span>
          <CopyButton text={data.improved_text} label="Copy Improved" />
        </div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
          {data.improved_text}
        </p>
      </div>

      {data.changes_summary?.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Improvements Made
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-800">
            {data.changes_summary.map((change, idx) => (
              <li key={idx}>{change}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function ResultPanel({
  operation,
  isLoading,
  apiError,
  result,
  editedResult,
  onEditResultField,
  isSavingDraft,
  savedDraft,
  saveDraftError,
  onSaveDraft,
}) {
  return (
    <div className="flex min-h-[340px] flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">AI Result</h2>
        {result?.data?.model_used && !isLoading && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {result.data.model_used}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <span className="h-7 w-7 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
          <p className="text-sm font-medium text-slate-700">
            Processing with Groq AI...
          </p>
          <p className="text-xs text-slate-500">
            Your input is preserved while we generate the response.
          </p>
        </div>
      ) : apiError ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <p className="font-semibold">Request Failed</p>
          <p className="mt-1">{apiError.message}</p>
          {Array.isArray(apiError.details) && apiError.details.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-rose-700">
              {apiError.details.map((d, idx) => (
                <li key={idx}>
                  {d.field ? `${d.field}: ` : ""}
                  {d.issue}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : result ? (
        <div className="flex flex-1 flex-col justify-between gap-4">
          <SuccessContent
            result={result}
            editedResult={editedResult}
            onEditResultField={onEditResultField}
            isSavingDraft={isSavingDraft}
            savedDraft={savedDraft}
            saveDraftError={saveDraftError}
            onSaveDraft={onSaveDraft}
          />
          <p className="text-right text-xs text-slate-400">
            Saved to history (ID #{result.data.history_id})
          </p>
        </div>
      ) : (
        <EmptyState operation={operation} />
      )}
    </div>
  );
}
