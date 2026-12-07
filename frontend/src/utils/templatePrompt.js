/**
 * Helpers for combining a selected built-in template with user-supplied context.
 */

/**
 * Validate the template context textarea before generating.
 * @param {string} contextText
 */
export function validateTemplateContext(contextText) {
  const trimmed = (contextText || "").trim();
  if (!trimmed) {
    return "Please describe your specific situation in the Context box before using this template.";
  }
  if (trimmed.length > 5000) {
    return "Context must be 5,000 characters or fewer.";
  }
  return "";
}

/**
 * Build a structured generation prompt combining the selected template's purpose and structure
 * with the user's specific context, while enforcing strict non-invention accuracy rules.
 * @param {{template: {name: string, purpose: string, sampleSubject: string, sampleBody: string}, userContext: string}} params
 */
export function buildTemplateGenerationPrompt({ template, userContext }) {
  const cleanedContext = (userContext || "").trim();
  return [
    `Generate two distinct email alternatives based on the "${template.name}" template.`,
    `Email Purpose: ${template.purpose}`,
    "",
    "Reference Template Structure:",
    `Subject Pattern: ${template.sampleSubject}`,
    "Body Structure:",
    template.sampleBody,
    "",
    `User's Specific Context: ${cleanedContext}`,
    "",
    "Instructions:",
    "- Follow the template's purpose and structure while adapting it naturally to the user's context.",
    "- Strictly preserve all facts supplied by the user.",
    "- NEVER invent dates, durations, recipient names or genders, reasons, personal details, qualifications, work experience, promises, commitments, or contact information.",
    "- Keep placeholders (such as [Date] or [Your Name]) where required details are missing instead of guessing.",
  ].join("\n");
}

/**
 * Format the original user input shown in the Workspace CompactInputPreview / OriginalInputModal.
 * @param {{templateName: string, userContext: string}} params
 */
export function formatTemplateOriginalInput({ templateName, userContext }) {
  return `Template: ${templateName}\n\nContext:\n${(userContext || "").trim()}`;
}
