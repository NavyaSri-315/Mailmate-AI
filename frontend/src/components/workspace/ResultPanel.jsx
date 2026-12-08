import { getOperationTheme } from "../../utils/operationTheme";
import { getEmailTextStats } from "../../utils/textStats";
import CopyButton from "../CopyButton";
import OperationIcon from "./OperationIcon";

function EmptyState({ operation }) {
  const details = {
    generate: {
      title: "Two tailored drafts will appear here",
      hint: "Describe who you are writing to and what you need, then choose Tone, Length, and Language.",
      steps: [
        "Compare two distinct email alternatives side by side",
        "Pick your favorite, edit subject or body, and refine if needed",
      ],
    },
    summarize: {
      title: "Structured summary ready in seconds",
      hint: "Paste any email or thread on the left to extract the core message and next steps.",
      steps: [
        "Concise overview tailored to Brief or Detailed depth",
        "Bulleted key points, action items, and one-click Save as Draft",
      ],
    },
    improve: {
      title: "Polished wording with clear change notes",
      hint: "Paste your draft on the left to fix grammar, clarity, and flow while keeping your original language.",
      steps: [
        "Cleaned-up email ready to copy with one click",
        "Summary of specific improvements made to your text",
      ],
    },
  };

  const info = details[operation] || details.generate;
  const theme = getOperationTheme(operation);

  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface-muted/45 p-7 text-center">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${theme.iconContainer}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <rect width="20" height="16" x="2" y="4" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      </div>
      <p className="mt-3 text-sm font-semibold text-ink">{info.title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
        {info.hint}
      </p>
      <ul className="mt-4 space-y-1.5 text-left text-xs text-ink-muted">
        {info.steps.map((step) => (
          <li key={step} className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${theme.bulletDot}`} />
            <span>{step}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EmailEditorSection({
  operation = "generate",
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
  const theme = getOperationTheme(operation);
  const fullEmail = currentSubject
    ? `Subject: ${currentSubject}\n\n${currentBody}`
    : currentBody;
  const textStats = getEmailTextStats({
    subject: currentSubject,
    body: currentBody,
  });

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-line bg-surface-muted p-3">
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="result-subject"
            className="text-xs font-semibold uppercase tracking-wide text-ink-muted"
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
          className={`w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm font-medium text-ink ${theme.inputFocus}`}
        />
      </div>

      <div className="rounded-lg border border-line bg-surface p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="result-body"
            className="text-xs font-semibold uppercase tracking-wide text-ink-muted"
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
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${theme.primaryButton}`}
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
          className={`w-full rounded-md border border-line bg-surface-muted/40 px-3 py-2 text-sm leading-relaxed text-ink focus:bg-surface ${theme.inputFocus}`}
        />
        <div
          aria-live="polite"
          data-testid="email-text-stats"
          className="mt-2 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-xs text-ink-muted"
        >
          <span>
            Words:{" "}
            <strong className="font-semibold text-ink">
              {textStats.words.toLocaleString()}
            </strong>
          </span>
          <span>
            Characters (including spaces):{" "}
            <strong className="font-semibold text-ink">
              {textStats.characters.toLocaleString()}
            </strong>
          </span>
        </div>
      </div>

      {savedDraft && (
        <div
          role="status"
          className="rounded-lg border border-success/30 bg-success-soft px-3 py-2 text-xs font-medium text-success"
        >
          Saved to Drafts (Draft #{savedDraft.id}).
        </div>
      )}

      {saveDraftError && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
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
  const theme = getOperationTheme("generate");
  const currentSubject = editedResult?.subject || "";
  const currentBody = editedResult?.body || "";
  const canSaveDraft =
    Boolean(currentSubject.trim()) && Boolean(currentBody.trim());

  return (
    <div className="space-y-4">
      {templateName && (
        <div className="flex items-center gap-2">
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${theme.badge}`}
          >
            Template: {templateName}
          </span>
        </div>
      )}

      <EmailEditorSection
        operation="generate"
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
  const theme = getOperationTheme("generate");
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
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Choose an Alternative (None selected)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {alternatives.map((alt, idx) => (
              <div
                key={idx}
                className={`flex flex-col justify-between rounded-lg border border-line bg-surface p-4 transition-all duration-150 hover:shadow-xs ${theme.optionCardHover}`}
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${theme.darkText}`}>
                      Option {idx + 1}
                    </span>
                  </div>
                  <p className="break-words text-sm font-semibold text-ink">
                    {alt.subject}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-ink-muted">
                    {alt.body}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isActionBusy}
                  onClick={() => onSelectAlternative(idx)}
                  className={`mt-4 w-full rounded-md border border-line bg-surface-muted px-3 py-2 text-xs font-medium text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${theme.optionSelectButton}`}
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
            operation="generate"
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

          <div className="rounded-lg border border-line bg-surface-muted p-4">
            <label
              htmlFor="ws-modify-instructions"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted"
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
              className={`w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 disabled:bg-surface-muted ${theme.inputFocus}`}
            />

            {regenerateError && (
              <div
                role="alert"
                className="mt-2 rounded-md border border-danger/30 bg-danger-soft px-3 py-1.5 text-xs text-danger"
              >
                {regenerateError}
              </div>
            )}

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={onRegenerate}
                disabled={isActionBusy}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${theme.primaryButton}`}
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
    const theme = getOperationTheme("summarize");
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
        <div
          className={`rounded-lg border border-line bg-surface p-4 ${theme.sectionAccent}`}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`text-xs font-semibold uppercase tracking-wide ${theme.darkText}`}
            >
              Summary
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={copyBundle} label="Copy Summary" />
              <button
                type="button"
                onClick={onSaveDraft}
                disabled={!canSaveSummary || isSavingDraft || Boolean(savedDraft)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${theme.primaryButton}`}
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
          <p className="text-sm leading-relaxed text-ink">
            {data.summary}
          </p>
        </div>

        {savedDraft && (
          <div
            role="status"
            className="rounded-lg border border-success/30 bg-success-soft px-3 py-2 text-xs font-medium text-success"
          >
            Saved to Drafts (Draft #{savedDraft.id}).
          </div>
        )}

        {saveDraftError && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
          >
            {saveDraftError}
          </div>
        )}

        {data.key_points?.length > 0 && (
          <div className="rounded-lg border border-line bg-surface-muted p-4">
            <h3
              className={`mb-2 text-xs font-semibold uppercase tracking-wide ${theme.darkText}`}
            >
              Key Points
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
              {data.key_points.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </div>
        )}

        {data.action_items?.length > 0 && (
          <div className="rounded-lg border border-line bg-surface-muted p-4">
            <h3
              className={`mb-2 text-xs font-semibold uppercase tracking-wide ${theme.darkText}`}
            >
              Action Items
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
              {data.action_items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const improveTheme = getOperationTheme("improve");

  return (
    <div className="space-y-4">
      <div
        className={`rounded-lg border border-line bg-surface p-4 ${improveTheme.sectionAccent}`}
      >
        <div className="mb-2 flex items-center justify-between">
          <span
            className={`text-xs font-semibold uppercase tracking-wide ${improveTheme.darkText}`}
          >
            Improved Email
          </span>
          <CopyButton text={data.improved_text} label="Copy Improved" />
        </div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
          {data.improved_text}
        </p>
      </div>

      {data.changes_summary?.length > 0 && (
        <div className="rounded-lg border border-line bg-surface-muted p-4">
          <h3
            className={`mb-2 text-xs font-semibold uppercase tracking-wide ${improveTheme.darkText}`}
          >
            Improvements Made
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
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
  const activeOp = result?.operation || operation;
  const theme = getOperationTheme(activeOp);

  return (
    <div className="flex min-h-[340px] flex-col rounded-lg border border-line bg-surface p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-md ${theme.iconContainer}`}
          >
            <OperationIcon operation={activeOp} className="h-3.5 w-3.5" />
          </span>
          <h2 className={`text-base font-semibold ${theme.darkText}`}>
            AI Result
          </h2>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <span
            className={`h-7 w-7 animate-spin rounded-full border-3 ${theme.spinner}`}
          />
          <p className="text-sm font-medium text-ink">
            Processing with AI...
          </p>
          <p className="text-xs text-ink-muted">
            Your input is preserved while we generate the response.
          </p>
        </div>
      ) : apiError ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <p className="font-semibold">Request Failed</p>
          <p className="mt-1">{apiError.message}</p>
          {Array.isArray(apiError.details) && apiError.details.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-danger">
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
          <p className="text-right text-xs text-ink-muted">
            Saved to history (ID #{result.data.history_id})
          </p>
        </div>
      ) : (
        <EmptyState operation={operation} />
      )}
    </div>
  );
}
