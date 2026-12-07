/**
 * Pure helpers for single-textarea prompt enhancement and Undo state management.
 */

function tokenizeWords(text) {
  return (text || "")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Return true when the user cleared the prompt or replaced it with a completely new prompt,
 * meaning the stored Undo snapshot and enhanced badge should be cleared.
 * Small manual edits to the enhanced text return false so Undo still works.
 * @param {string | null} enhancedBaseline
 * @param {string} nextText
 */
export function isPromptCompletelyReplaced(enhancedBaseline, nextText) {
  if (!(nextText || "").trim()) {
    return true;
  }
  if (!enhancedBaseline) {
    return false;
  }

  const baseWords = tokenizeWords(enhancedBaseline);
  const nextWords = tokenizeWords(nextText);
  if (baseWords.length < 3 || nextWords.length < 3) {
    return false;
  }

  const baseSet = new Set(baseWords);
  let overlapCount = 0;
  for (const word of new Set(nextWords)) {
    if (baseSet.has(word)) {
      overlapCount += 1;
    }
  }
  const minSize = Math.min(baseSet.size, new Set(nextWords).size);
  return minSize > 0 && overlapCount / minSize < 0.2;
}

/**
 * Validate a prompt string for enhancement or generation.
 * @param {string} text
 * @param {string} tone
 * @param {string} emptyMessage
 */
export function validateGeneratePrompt(text, tone, emptyMessage) {
  const trimmed = (text || "").trim();
  if (!trimmed) {
    return emptyMessage;
  }
  if (trimmed.length > 10000) {
    return "Prompt must be 10,000 characters or fewer.";
  }
  if (!(tone || "").trim()) {
    return "Please select or enter a tone.";
  }
  return "";
}
