import { LENGTH_OPTIONS, TONE_OPTIONS } from "../../utils/generateOptions";
import { SUPPORTED_LANGUAGES } from "../../utils/languages";
import { getOperationTheme } from "../../utils/operationTheme";
import OperationIcon from "./OperationIcon";

const DETAIL_OPTIONS = [
  { value: "Brief", label: "Brief (Main points)" },
  { value: "Detailed", label: "Detailed (In-depth)" },
];

const SUBMIT_LABELS = {
  generate: "Generate Email",
  summarize: "Summarize Email",
  improve: "Improve Email",
};

export default function WorkspaceForm({
  operation,
  form,
  isLoading,
  isGenerating = false,
  isEnhanced = false,
  canUndo = false,
  isEnhancing = false,
  enhanceError = "",
  voiceLanguage = "English",
  isRecording = false,
  voiceError = "",
  onChangeVoiceLanguage,
  onToggleVoice,
  validationError,
  onChange,
  onEnhance,
  onUndo,
  onSubmit,
  onReset,
}) {
  const theme = getOperationTheme(operation);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-line/70 pb-3">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-md ${theme.iconContainer}`}
          >
            <OperationIcon operation={operation} className="h-3.5 w-3.5" />
          </span>
          <h2 className={`text-base font-semibold ${theme.darkText}`}>Input</h2>
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${theme.badge}`}
          >
            {operation}
          </span>
        </div>
        <button
          type="button"
          onClick={onReset}
          disabled={isLoading}
          className="rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          Clear / Reset
        </button>
      </div>

      {operation === "generate" ? (
        <>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="ws-prompt"
                className="block text-sm font-medium text-ink"
              >
                Email Purpose / Prompt <span className="text-danger">*</span>
              </label>
              {isEnhanced && (
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${theme.badge}`}
                >
                  Enhanced
                </span>
              )}
            </div>
            <div className="relative">
              <textarea
                id="ws-prompt"
                rows={5}
                value={form.prompt}
                onChange={(e) => onChange("prompt", e.target.value)}
                disabled={isLoading}
                placeholder="e.g., I need 10 days leave to attend a marriage. Write an email to my HOD."
                className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 disabled:bg-surface-muted ${theme.inputFocus}`}
              />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onEnhance}
                  disabled={isLoading || !form.prompt.trim()}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${theme.subtleButton}`}
                >
                  {isEnhancing && (
                    <span
                      className={`h-3.5 w-3.5 animate-spin rounded-full border-2 ${theme.subtleSpinner}`}
                    />
                  )}
                  {isEnhancing ? "Enhancing..." : "Enhance Prompt"}
                </button>
                {canUndo && (
                  <button
                    type="button"
                    onClick={onUndo}
                    disabled={isLoading}
                    className={`inline-flex items-center rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50 ${theme.focusRing}`}
                  >
                    Undo
                  </button>
                )}

                <div className="flex items-center gap-1.5 rounded-lg border border-line bg-surface-muted px-2 py-1">
                  <label htmlFor="ws-voice-language" className="sr-only">
                    Voice Language
                  </label>
                  <select
                    id="ws-voice-language"
                    aria-label="Voice recognition language"
                    value={voiceLanguage}
                    onChange={(e) => onChangeVoiceLanguage?.(e.target.value)}
                    disabled={isLoading || isRecording}
                    className="bg-transparent text-xs font-medium text-ink focus:outline-none disabled:opacity-50"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                  <button
                    id="ws-voice-mic"
                    type="button"
                    onClick={onToggleVoice}
                    disabled={isLoading}
                    aria-pressed={isRecording}
                    aria-label={
                      isRecording ? "Stop voice recording" : "Start voice input"
                    }
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${theme.focusRing} ${
                      isRecording
                        ? "bg-danger text-white hover:opacity-90"
                        : "border border-line bg-surface text-ink hover:bg-surface-muted"
                    }`}
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className={`h-3.5 w-3.5 ${isRecording ? "animate-pulse" : ""}`}
                      aria-hidden="true"
                    >
                      <path d="M7 4a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0V4Z" />
                      <path d="M5.5 9.643a.75.75 0 0 0-1.5 0V10c0 3.06 2.29 5.585 5.25 5.954V17.5h-1.5a.75.75 0 0 0 0 1.5h4.5a.75.75 0 0 0 0-1.5h-1.5v-1.546A6.001 6.001 0 0 0 16 10v-.357a.75.75 0 0 0-1.5 0V10a4.5 4.5 0 0 1-9 0v-.357Z" />
                    </svg>
                    {isRecording ? "Listening..." : "Voice"}
                  </button>
                </div>
              </div>
              <p className="text-xs text-ink-muted">
                {form.prompt.length.toLocaleString()} / 10,000
              </p>
            </div>
          </div>

          {isRecording && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger-soft px-3 py-1.5 text-xs font-medium text-danger"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-danger" />
              Recording in {voiceLanguage}. Speak your prompt and click again to stop.
            </div>
          )}

          {voiceError && (
            <div
              role="alert"
              className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-sm text-warning"
            >
              {voiceError}
            </div>
          )}

          {enhanceError && (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
            >
              {enhanceError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 rounded-lg border border-line/80 bg-surface-muted/60 p-3.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="ws-tone"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Tone
              </label>
              <select
                id="ws-tone"
                value={form.tone}
                onChange={(e) => onChange("tone", e.target.value)}
                disabled={isLoading}
                className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink disabled:bg-surface-muted ${theme.inputFocus}`}
              >
                {TONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ws-generate-length"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Email Length
              </label>
              <select
                id="ws-generate-length"
                value={form.length}
                onChange={(e) => onChange("length", e.target.value)}
                disabled={isLoading}
                className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink disabled:bg-surface-muted ${theme.inputFocus}`}
              >
                {LENGTH_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ws-generate-language"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Output Language
              </label>
              <select
                id="ws-generate-language"
                value={form.language}
                onChange={(e) => onChange("language", e.target.value)}
                disabled={isLoading}
                className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink disabled:bg-surface-muted ${theme.inputFocus}`}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </>
      ) : (
        <>
          <div>
            <label
              htmlFor="ws-email-text"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Email Content <span className="text-danger">*</span>
            </label>
            <textarea
              id="ws-email-text"
              rows={7}
              value={form.emailText}
              onChange={(e) => onChange("emailText", e.target.value)}
              disabled={isLoading}
              placeholder="Paste or type the email text here..."
              className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 disabled:bg-surface-muted ${theme.inputFocus}`}
            />
            <p className="mt-1 text-right text-xs text-ink-muted">
              {form.emailText.length.toLocaleString()} /{" "}
              {operation === "summarize" ? "20,000" : "15,000"}
            </p>
          </div>

          {operation === "summarize" && (
            <div className="grid grid-cols-1 gap-3.5 rounded-lg border border-line/80 bg-surface-muted/60 p-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ws-summarize-detail"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Summary Detail
                </label>
                <select
                  id="ws-summarize-detail"
                  value={form.detail}
                  onChange={(e) => onChange("detail", e.target.value)}
                  disabled={isLoading}
                  className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink disabled:bg-surface-muted ${theme.inputFocus}`}
                >
                  {DETAIL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ws-summarize-language"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Output Language
                </label>
                <select
                  id="ws-summarize-language"
                  value={form.language}
                  onChange={(e) => onChange("language", e.target.value)}
                  disabled={isLoading}
                  className={`w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink disabled:bg-surface-muted ${theme.inputFocus}`}
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </>
      )}

      {validationError && (
        <div
          role="alert"
          className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-sm text-warning"
        >
          {validationError}
        </div>
      )}

      <div className="pt-1">
        <button
          type="submit"
          disabled={isLoading}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${theme.primaryButton}`}
        >
          {isGenerating && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          {isGenerating ? "Processing..." : SUBMIT_LABELS[operation]}
        </button>
      </div>
    </form>
  );
}
