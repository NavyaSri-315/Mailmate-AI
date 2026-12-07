import { LENGTH_OPTIONS, TONE_OPTIONS } from "../../utils/generateOptions";
import { SUPPORTED_LANGUAGES } from "../../utils/languages";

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
  validationError,
  onChange,
  onEnhance,
  onUndo,
  onSubmit,
  onReset,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">Input</h2>
        <button
          type="button"
          onClick={onReset}
          disabled={isLoading}
          className="text-xs font-medium text-slate-500 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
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
                className="block text-sm font-medium text-slate-700"
              >
                Email Purpose / Prompt <span className="text-rose-500">*</span>
              </label>
              {isEnhanced && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                  Enhanced
                </span>
              )}
            </div>
            <textarea
              id="ws-prompt"
              rows={5}
              value={form.prompt}
              onChange={(e) => onChange("prompt", e.target.value)}
              disabled={isLoading}
              placeholder="e.g., I need 10 days leave to attend a marriage. Write an email to my HOD."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onEnhance}
                  disabled={isLoading || !form.prompt.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isEnhancing && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-300 border-t-indigo-700" />
                  )}
                  {isEnhancing ? "Enhancing..." : "Enhance Prompt"}
                </button>
                {canUndo && (
                  <button
                    type="button"
                    onClick={onUndo}
                    disabled={isLoading}
                    className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Undo
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {form.prompt.length.toLocaleString()} / 10,000
              </p>
            </div>
          </div>

          {enhanceError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
            >
              {enhanceError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="ws-tone"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Tone
              </label>
              <select
                id="ws-tone"
                value={form.tone}
                onChange={(e) => onChange("tone", e.target.value)}
                disabled={isLoading}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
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
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email Length
              </label>
              <select
                id="ws-generate-length"
                value={form.length}
                onChange={(e) => onChange("length", e.target.value)}
                disabled={isLoading}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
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
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Output Language
              </label>
              <select
                id="ws-generate-language"
                value={form.language}
                onChange={(e) => onChange("language", e.target.value)}
                disabled={isLoading}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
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
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Email Content <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="ws-email-text"
              rows={7}
              value={form.emailText}
              onChange={(e) => onChange("emailText", e.target.value)}
              disabled={isLoading}
              placeholder="Paste or type the email text here..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
            />
            <p className="mt-1 text-right text-xs text-slate-400">
              {form.emailText.length.toLocaleString()} /{" "}
              {operation === "summarize" ? "20,000" : "15,000"}
            </p>
          </div>

          {operation === "summarize" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ws-summarize-detail"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Summary Detail
                </label>
                <select
                  id="ws-summarize-detail"
                  value={form.detail}
                  onChange={(e) => onChange("detail", e.target.value)}
                  disabled={isLoading}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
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
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Output Language
                </label>
                <select
                  id="ws-summarize-language"
                  value={form.language}
                  onChange={(e) => onChange("language", e.target.value)}
                  disabled={isLoading}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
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
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
        >
          {validationError}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-1">
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60"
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
