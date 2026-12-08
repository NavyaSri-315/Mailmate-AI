import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { generateTemplateEmail } from "../api/emailApi";
import { EMAIL_TEMPLATES } from "../data/emailTemplates";
import { LENGTH_OPTIONS, TONE_OPTIONS } from "../utils/generateOptions";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../utils/languages";
import {
  formatTemplateOriginalInput,
  validateTemplateContext,
} from "../utils/templatePrompt";

export default function TemplatesPage() {
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState(EMAIL_TEMPLATES[0].id);
  const [searchQuery, setSearchQuery] = useState("");
  const [userContext, setUserContext] = useState("");
  const [tone, setTone] = useState(EMAIL_TEMPLATES[0].defaultTone);
  const [length, setLength] = useState("Medium");
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
  const [isGenerating, setIsGenerating] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState("");

  const selectedTemplate =
    EMAIL_TEMPLATES.find((t) => t.id === selectedId) || EMAIL_TEMPLATES[0];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleTemplates = normalizedQuery
    ? EMAIL_TEMPLATES.filter(
        (t) =>
          t.name.toLowerCase().includes(normalizedQuery) ||
          t.description.toLowerCase().includes(normalizedQuery) ||
          t.purpose.toLowerCase().includes(normalizedQuery)
      )
    : EMAIL_TEMPLATES;

  const handleSelectCategory = (template) => {
    if (isGenerating) return;
    setSelectedId(template.id);
    setTone(template.defaultTone);
    setValidationError("");
    setApiError("");
  };

  const handleUseTemplate = async (e) => {
    e.preventDefault();
    if (isGenerating) return;

    const clientError = validateTemplateContext(userContext);
    if (clientError) {
      setValidationError(clientError);
      return;
    }

    setValidationError("");
    setApiError("");
    setIsGenerating(true);

    try {
      const data = await generateTemplateEmail({
        template_name: selectedTemplate.name,
        template_purpose: selectedTemplate.purpose,
        template_subject: selectedTemplate.sampleSubject,
        template_body: selectedTemplate.sampleBody,
        user_context: userContext.trim(),
        tone,
        language,
        length,
      });
      navigate("/", {
        state: {
          templateResult: {
            data,
            originalInput: formatTemplateOriginalInput({
              templateName: selectedTemplate.name,
              userContext,
            }),
            tone,
            language,
            length,
          },
        },
      });
    } catch (err) {
      setApiError(err.message || "Failed to generate email from template.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Email Templates
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Choose a built-in template, describe your situation, and generate a
          personalized email in the Workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside
          aria-label="Template Categories"
          className="space-y-3 lg:col-span-4"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Categories ({visibleTemplates.length})
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-xs font-medium text-accent hover:text-accent-hover"
              >
                Clear
              </button>
            )}
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates..."
            aria-label="Search email templates"
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
          {visibleTemplates.length === 0 ? (
            <div className="rounded-lg border border-dashed border-line bg-surface-muted/50 p-5 text-center">
              <p className="text-xs font-medium text-ink">
                No templates match &ldquo;{searchQuery}&rdquo;
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {visibleTemplates.map((template) => {
                const isSelected = template.id === selectedTemplate.id;
                return (
                  <button
                    key={template.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => handleSelectCategory(template)}
                    className={`w-full rounded-lg border p-3.5 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? "border-accent bg-accent-soft ring-1 ring-accent/30"
                        : "border-line bg-surface hover:border-accent/40 hover:bg-surface-muted/50"
                    }`}
                  >
                    <p className="text-sm font-semibold text-ink">
                      {template.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {template.description}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <section className="space-y-5 lg:col-span-8">
          <div className="rounded-lg border border-line bg-surface p-5 shadow-xs">
            <div className="border-b border-line pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-ink">
                  {selectedTemplate.name}
                </h2>
                <span className="rounded-md bg-surface-muted px-2.5 py-0.5 text-xs font-medium capitalize text-ink-muted">
                  Suggested Tone: {selectedTemplate.defaultTone}
                </span>
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                {selectedTemplate.description}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                <strong className="font-semibold text-ink">
                  Purpose:
                </strong>{" "}
                {selectedTemplate.purpose}
              </p>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Template Preview
              </p>
              <div className="space-y-3 rounded-lg border border-line bg-surface-muted p-4">
                <div>
                  <span className="text-xs font-semibold text-ink-muted">
                    Subject
                  </span>
                  <p className="mt-0.5 break-words text-sm font-medium text-ink">
                    {selectedTemplate.sampleSubject}
                  </p>
                </div>
                <div className="border-t border-line pt-3">
                  <span className="text-xs font-semibold text-ink-muted">
                    Body
                  </span>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                    {selectedTemplate.sampleBody}
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleUseTemplate}
              noValidate
              className="mt-5 space-y-4 border-t border-line pt-5"
            >
              <div>
                <label
                  htmlFor="template-context"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Context <span className="text-danger">*</span>
                </label>
                <textarea
                  id="template-context"
                  rows={4}
                  value={userContext}
                  onChange={(e) => {
                    setUserContext(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  disabled={isGenerating}
                  placeholder={selectedTemplate.contextPlaceholder}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-surface-muted"
                />
                <p className="mt-1 text-xs text-ink-muted">
                  Only facts you provide will be used; missing details remain as
                  placeholders.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 rounded-lg border border-line/80 bg-surface-muted/60 p-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="template-tone"
                    className="mb-1.5 block text-sm font-medium text-ink"
                  >
                    Tone
                  </label>
                  <select
                    id="template-tone"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    disabled={isGenerating}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-surface-muted"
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
                    htmlFor="template-length"
                    className="mb-1.5 block text-sm font-medium text-ink"
                  >
                    Email Length
                  </label>
                  <select
                    id="template-length"
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    disabled={isGenerating}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-surface-muted"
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
                    htmlFor="template-language"
                    className="mb-1.5 block text-sm font-medium text-ink"
                  >
                    Output Language
                  </label>
                  <select
                    id="template-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    disabled={isGenerating}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-surface-muted"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-sm text-warning"
                >
                  {validationError}
                </div>
              )}

              {apiError && (
                <div
                  role="alert"
                  className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
                >
                  {apiError}
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-medium text-white shadow-xs transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isGenerating && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  )}
                  {isGenerating ? "Generating..." : "Use Template"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
