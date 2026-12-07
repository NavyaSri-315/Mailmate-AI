/**
 * Compute word count and character count (including spaces) for displayed email text.
 * Uses Unicode-whitespace splitting so English, Hindi, Telugu, Spanish, French,
 * and German scripts are counted accurately without breaking on combining marks.
 *
 * @param {{ subject?: string, body?: string }} email
 * @returns {{ words: number, characters: number }}
 */
export function getEmailTextStats({ subject = "", body = "" } = {}) {
  const safeSubject = typeof subject === "string" ? subject : "";
  const safeBody = typeof body === "string" ? body : "";

  const parts = [];
  if (safeSubject.length > 0) parts.push(safeSubject);
  if (safeBody.length > 0) parts.push(safeBody);

  const combined = parts.join("\n");
  const trimmed = combined.trim();

  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    characters: combined.length,
  };
}
