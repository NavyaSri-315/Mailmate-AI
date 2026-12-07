import { getEmailTextStats } from "../../utils/textStats";
import CopyButton from "../CopyButton";

function EmptyState({ operation }) {
  const hints = {
    generate:
      "Enter a prompt, tone, length, and language to generate two distinct email alternatives.",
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

function EmailEditorSection({
  currentSubject,
  currentBody,
  onEditResultField,
  isActionBusy,
  canSaveDraft,
  isSavingDraft,
  savedDraft,
  saveDraftError,
  onSaveDraft,
}) {
  const fullEmail = currentSubject
    ? `Subject: ${currentSubject}\n\n${currentBody}`
    : currentBody;
  const textStats = getEmailTextStats({
    subject: currentSubject,
    body: currentBody,
  });

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="result-subject"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Subject (Editable)
          </label>
          <CopyButton text={currentSubject} label="Copy Subject" />
        </div>
        <input
          id="result-subject"
          type="text"
          value={currentSubject}
          onChange={(e) => onEditResultField("subject", e.target.value)}
          disabled={isActionBusy}
          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="result-body"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Body (Editable)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={currentBody} label="Copy Body" />
            <CopyButton text={fullEmail} label="Copy All" />
            <button
              type="button"
              onClick={onSaveDraft}
              disabled={!canSaveDraft || isActionBusy || Boolean(savedDraft)}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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
          </div>
        </div>
        <textarea
          id="result-body"
          rows={7}
          value={currentBody}
          onChange={(e) => onEditResultField("body", e.target.value)}
          disabled={isActionBusy}
          className="w-full rounded-md border border-slate-200 bg-slate-50/40 px-3 py-2 text-sm leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <div
          aria-live="polite"
          data-testid="email-text-stats"
          className="mt-2 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-xs text-slate-500"
        >
          <span>
            Words:{" "}
            <strong className="font-semibold text-slate-700">
              {textStats.words.toLocaleString()}
            </strong>
          </span>
          <span>
            Characters (including spaces):{" "}
            <strong className="font-semibold text-slate-700">
              {textStats.characters.toLocaleString()}
            </strong>
          </span>
        </div>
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

function TemplateResultView({
  templateName,
  editedResult,
  onEditResultField,
  isSavingDraft,
  savedDraft,
  saveDraftError,
  onSaveDraft,
}) {
  const currentSubject = editedResult?.subject || "";
  const currentBody = editedResult?.body || "";
  const canSaveDraft =
    Boolean(currentSubject.trim()) && Boolean(currentBody.trim());

  return (
    <div className="space-y-4">
      {templateName && (
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
            Template: {templateName}
          </span>
        </div>
      )}

      <EmailEditorSection
        currentSubject={currentSubject}
        currentBody={currentBody}
        onEditResultField={onEditResultField}
        isActionBusy={isSavingDraft}
        canSaveDraft={canSaveDraft}
        isSavingDraft={isSavingDraft}
        savedDraft={savedDraft}
        saveDraftError={saveDraftError}
        onSaveDraft={onSaveDraft}
      />
    </div>
  );
}

function GenerateResultView({
  alternatives,
  selectedIndex,
  editedResult,
  onSelectAlternative,
  onEditResultField,
  modificationInstructions,
  onChangeModification,
  onRegenerate,
  isRegenerating,
  regenerateError,
  isSavingDraft,
  savedDraft,
  saveDraftError,
  onSaveDraft,
}) {
  const isActionBusy = isRegenerating || isSavingDraft;
  const currentSubject = editedResult?.subject || "";
  const currentBody = editedResult?.body || "";
  const canSaveDraft =
    selectedIndex !== null &&
    Boolean(currentSubject.trim()) &&
    Boolean(currentBody.trim());

  return (
    <div className="space-y-5">
      {selectedIndex === null && (
        <div>
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Choose an Alternative (None selected)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {alternatives.map((alt, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5 transition-all hover:border-slate-300"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-700">
                      Option {idx + 1}
                    </span>
                  </div>
                  <p className="break-words text-sm font-semibold text-slate-900">
                    {alt.subject}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700">
                    {alt.body}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isActionBusy}
                  onClick={() => onSelectAlternative(idx)}
                  className="mt-4 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Select This Email
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedIndex !== null && editedResult && (
        <div className="space-y-4">
          <EmailEditorSection
            currentSubject={currentSubject}
            currentBody={currentBody}
            onEditResultField={onEditResultField}
            isActionBusy={isActionBusy}
            canSaveDraft={canSaveDraft}
            isSavingDraft={isSavingDraft}
            savedDraft={savedDraft}
            saveDraftError={saveDraftError}
            onSaveDraft={onSaveDraft}
          />

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <label
              htmlFor="ws-modify-instructions"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Refine Selected Email
            </label>
            <textarea
              id="ws-modify-instructions"
              rows={2}
              maxLength={2000}
              value={modificationInstructions}
              onChange={(e) => onChangeModification(e.target.value)}
              disabled={isActionBusy}
              placeholder="e.g., Make it more polite and slightly shorter."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100"
            />

            {regenerateError && (
              <div
                role="alert"
                className="mt-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-800"
              >
                {regenerateError}
              </div>
            )}

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={onRegenerate}
                disabled={isActionBusy}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isRegenerating && (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                )}
                {isRegenerating ? "Regenerating..." : "Regenerate Selected"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SuccessContent({
  result,
  editedResult,
  selectedIndex,
  onSelectAlternative,
  onEditResultField,
  modificationInstructions,
  onChangeModification,
  onRegenerate,
  isRegenerating,
  regenerateError,
  isSavingDraft,
  savedDraft,
  saveDraftError,
  onSaveDraft,
}) {
  const { operation } = result;
  const data = editedResult || result.data;

  if (operation === "generate_template") {
    return (
      <TemplateResultView
        templateName={result.data.template_name}
        editedResult={editedResult}
        onEditResultField={onEditResultField}
        isSavingDraft={isSavingDraft}
        savedDraft={savedDraft}
        saveDraftError={saveDraftError}
        onSaveDraft={onSaveDraft}
      />
    );
  }

  if (operation === "generate") {
    return (
      <GenerateResultView
        alternatives={result.data.alternatives || []}
        selectedIndex={selectedIndex}
        editedResult={editedResult}
        onSelectAlternative={onSelectAlternative}
        onEditResultField={onEditResultField}
        modificationInstructions={modificationInstructions}
        onChangeModification={onChangeModification}
        onRegenerate={onRegenerate}
        isRegenerating={isRegenerating}
        regenerateError={regenerateError}
        isSavingDraft={isSavingDraft}
        savedDraft={savedDraft}
        saveDraftError={saveDraftError}
        onSaveDraft={onSaveDraft}
      />
    );
  }

  if (operation === "summarize") {
    const canSaveSummary = Boolean(data.summary?.trim());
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
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Summary
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={copyBundle} label="Copy Summary" />
              <button
                type="button"
                onClick={onSaveDraft}
                disabled={!canSaveSummary || isSavingDraft || Boolean(savedDraft)}
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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
            </div>
          </div>
          <p className="text-sm leading-relaxed text-slate-800">
            {data.summary}
          </p>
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
  selectedIndex,
  onSelectAlternative,
  onEditResultField,
  modificationInstructions,
  onChangeModification,
  onRegenerate,
  isRegenerating,
  regenerateError,
  isSavingDraft,
  savedDraft,
  saveDraftError,
  onSaveDraft,
}) {
  return (
    <div className="flex min-h-[340px] flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">AI Result</h2>
      </div>

      {isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <span className="h-7 w-7 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
          <p className="text-sm font-medium text-slate-700">
            Processing with AI...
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
            selectedIndex={selectedIndex}
            onSelectAlternative={onSelectAlternative}
            onEditResultField={onEditResultField}
            modificationInstructions={modificationInstructions}
            onChangeModification={onChangeModification}
            onRegenerate={onRegenerate}
            isRegenerating={isRegenerating}
            regenerateError={regenerateError}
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
