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
  const [userContext, setUserContext] = useState("");
  const [tone, setTone] = useState(EMAIL_TEMPLATES[0].defaultTone);
  const [length, setLength] = useState("Medium");
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
  const [isGenerating, setIsGenerating] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState("");

  const selectedTemplate =
    EMAIL_TEMPLATES.find((t) => t.id === selectedId) || EMAIL_TEMPLATES[0];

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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Email Templates
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose a built-in template, describe your situation, and generate two
          personalized email alternatives in the Workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside
          aria-label="Template Categories"
          className="space-y-2 lg:col-span-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Categories ({EMAIL_TEMPLATES.length})
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {EMAIL_TEMPLATES.map((template) => {
              const isSelected = template.id === selectedTemplate.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleSelectCategory(template)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {template.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {template.description}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="space-y-5 lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="border-b border-slate-200 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  {selectedTemplate.name}
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                  Suggested Tone: {selectedTemplate.defaultTone}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {selectedTemplate.description}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                <strong className="font-semibold text-slate-700">
                  Purpose:
                </strong>{" "}
                {selectedTemplate.purpose}
              </p>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Template Preview
              </p>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div>
                  <span className="text-xs font-semibold text-slate-500">
                    Subject
                  </span>
                  <p className="mt-0.5 break-words text-sm font-medium text-slate-900">
                    {selectedTemplate.sampleSubject}
                  </p>
                </div>
                <div className="border-t border-slate-200 pt-3">
                  <span className="text-xs font-semibold text-slate-500">
                    Body
                  </span>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">
                    {selectedTemplate.sampleBody}
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleUseTemplate}
              noValidate
              className="mt-5 space-y-4 border-t border-slate-200 pt-5"
            >
              <div>
                <label
                  htmlFor="template-context"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Context <span className="text-rose-500">*</span>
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Only facts you provide will be used; missing details remain as
                  placeholders.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="template-tone"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Tone
                  </label>
                  <select
                    id="template-tone"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    disabled={isGenerating}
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
                    htmlFor="template-length"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Email Length
                  </label>
                  <select
                    id="template-length"
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    disabled={isGenerating}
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
                    htmlFor="template-language"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Output Language
                  </label>
                  <select
                    id="template-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    disabled={isGenerating}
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

              {validationError && (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
                >
                  {validationError}
                </div>
              )}

              {apiError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
                >
                  {apiError}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60"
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
