/**
 * Extract an email subject line (e.g., "Subject: ...") if present in raw email text.
 *
 * @param {string} emailText
 * @returns {string}
 */
export function extractSubjectFromEmailText(emailText) {
  if (typeof emailText !== "string" || !emailText.trim()) return "";
  const match = emailText.match(/^\s*subject:\s*(.+)$/im);
  return match ? match[1].trim() : "";
}

/**
 * Format an AI summary response into a draft payload preserving headings,
 * key points, and action items.
 *
 * @param {{ summaryData: { summary?: string, key_points?: string[], action_items?: string[] }, originalEmailText?: string }} params
 */
export function formatSummaryAsDraft({ summaryData, originalEmailText = "" }) {
  const summary = (summaryData?.summary || "").trim();
  const keyPoints = Array.isArray(summaryData?.key_points)
    ? summaryData.key_points.filter((p) => typeof p === "string" && p.trim())
    : [];
  const actionItems = Array.isArray(summaryData?.action_items)
    ? summaryData.action_items.filter((a) => typeof a === "string" && a.trim())
    : [];

  const extractedSubject = extractSubjectFromEmailText(originalEmailText);
  const subject = extractedSubject
    ? `Summary: ${extractedSubject}`
    : "Email Summary";

  const sections = [`Summary:\n${summary}`];
  if (keyPoints.length > 0) {
    sections.push(
      `Key Points:\n${keyPoints.map((point) => `- ${point.trim()}`).join("\n")}`
    );
  }
  if (actionItems.length > 0) {
    sections.push(
      `Action Items:\n${actionItems.map((item) => `- ${item.trim()}`).join("\n")}`
    );
  }

  return {
    title: subject.slice(0, 255),
    subject: subject.slice(0, 500),
    body: sections.join("\n\n"),
    category: "summary",
    status: "draft",
  };
}
