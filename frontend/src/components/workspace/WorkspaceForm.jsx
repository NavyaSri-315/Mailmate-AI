const TONE_OPTIONS = [
  { value: "professional", label: "Professional" },
  { value: "formal", label: "Formal" },
  { value: "friendly", label: "Friendly" },
  { value: "concise", label: "Concise" },
  { value: "academic", label: "Academic" },
  { value: "persuasive", label: "Persuasive" },
];

const SUBMIT_LABELS = {
  generate: "Generate Email",
  rewrite: "Rewrite Email",
  summarize: "Summarize Email",
  improve: "Improve Email",
};

export default function WorkspaceForm({
  operation,
  form,
  isLoading,
  validationError,
  onChange,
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
            <label
              htmlFor="ws-prompt"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Email Purpose / Prompt <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="ws-prompt"
              rows={5}
              value={form.prompt}
              onChange={(e) => onChange("prompt", e.target.value)}
              disabled={isLoading}
              placeholder="e.g., Follow up with Prof. Lee about my research internship application and ask for a brief 15-minute call next week."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
            />
            <p className="mt-1 text-right text-xs text-slate-400">
              {form.prompt.length.toLocaleString()} / 10,000
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                htmlFor="ws-recipient"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Recipient <span className="text-xs text-slate-400">(optional)</span>
              </label>
              <input
                id="ws-recipient"
                type="text"
                maxLength={255}
                value={form.recipient}
                onChange={(e) => onChange("recipient", e.target.value)}
                disabled={isLoading}
                placeholder="e.g., Hiring Manager, Prof. Lee"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="ws-context"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Context <span className="text-xs text-slate-400">(optional)</span>
            </label>
            <input
              id="ws-context"
              type="text"
              maxLength={200}
              value={form.context}
              onChange={(e) => onChange("context", e.target.value)}
              disabled={isLoading}
              placeholder="e.g., Academic, Job application, Client onboarding"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
            />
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

          {operation === "rewrite" && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="ws-rewrite-tone"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Target Tone
                </label>
                <select
                  id="ws-rewrite-tone"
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
                  htmlFor="ws-instructions"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Additional Instructions{" "}
                  <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="ws-instructions"
                  rows={2}
                  maxLength={2000}
                  value={form.instructions}
                  onChange={(e) => onChange("instructions", e.target.value)}
                  disabled={isLoading}
                  placeholder="e.g., Make it shorter and emphasize the Friday deadline."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                />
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
          {isLoading && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          {isLoading ? "Processing..." : SUBMIT_LABELS[operation]}
        </button>
      </div>
    </form>
  );
}
