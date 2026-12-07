/**
 * Pure helpers for dynamic workspace layout and compact input preview.
 */

/**
 * Determine the original user input string to preserve for the View Original Input modal.
 * For Generate, returns the pre-enhancement prompt if the user enhanced it; otherwise form.prompt.
 * For Summarize/Improve, returns form.emailText.
 * @param {string} operation
 * @param {{prompt: string, emailText: string}} form
 * @param {string | null} undoSnapshot
 */
export function getOriginalInputForSubmission(operation, form, undoSnapshot) {
  if (operation === "generate") {
    return undoSnapshot !== null ? undoSnapshot : form.prompt;
  }
  return form.emailText;
}

/**
 * Build a single-line compact preview string with bounded length.
 * @param {string} text
 * @param {number} [maxLength]
 */
export function formatCompactInputPreview(text, maxLength = 120) {
  const normalized = (text || "").replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

/**
 * Retain only the chosen alternative in active generation state and discard the unselected one.
 * @param {Record<string, any> | null} resultData
 * @param {number} index
 */
export function applyAlternativeSelection(resultData, index) {
  const chosen = resultData?.alternatives?.[index];
  if (!chosen) return null;
  const selectedCopy = { subject: chosen.subject, body: chosen.body };
  return {
    chosen: selectedCopy,
    nextData: {
      ...resultData,
      alternatives: [selectedCopy],
    },
  };
}
