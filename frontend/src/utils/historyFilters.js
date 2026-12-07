export const HISTORY_OPERATION_TABS = [
  { id: "all", label: "All" },
  { id: "generate", label: "Generate" },
  { id: "summarize", label: "Summarize" },
  { id: "improve", label: "Improve" },
];

export const HISTORY_DATE_FILTERS = [
  { id: "all", label: "All time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "custom", label: "Custom range" },
];

export const DEFAULT_HISTORY_FILTERS = {
  searchQuery: "",
  operation: "all",
  dateRange: "all",
  customStartDate: "",
  customEndDate: "",
};

/**
 * Extract searchable text (subject + email content) from a history entry.
 * Handles JSON outputs from generate/summarize/improve as well as plain text.
 *
 * @param {{ input_text?: string, output_text?: string }} entry
 * @returns {{ subjects: string[], searchableText: string }}
 */
export function extractSearchableHistoryText(entry) {
  const parts = [];
  const subjects = [];

  if (entry?.input_text) {
    parts.push(entry.input_text);
  }

  const rawOutput = entry?.output_text || "";
  if (rawOutput) {
    try {
      const parsed = JSON.parse(rawOutput);
      if (parsed && typeof parsed === "object") {
        if (typeof parsed.subject === "string" && parsed.subject.trim()) {
          subjects.push(parsed.subject);
          parts.push(parsed.subject);
        }
        if (typeof parsed.body === "string" && parsed.body.trim()) {
          parts.push(parsed.body);
        }
        if (Array.isArray(parsed.alternatives)) {
          for (const alt of parsed.alternatives) {
            if (alt && typeof alt === "object") {
              if (typeof alt.subject === "string" && alt.subject.trim()) {
                subjects.push(alt.subject);
                parts.push(alt.subject);
              }
              if (typeof alt.body === "string" && alt.body.trim()) {
                parts.push(alt.body);
              }
            }
          }
        }
        if (typeof parsed.summary === "string") parts.push(parsed.summary);
        if (Array.isArray(parsed.key_points)) parts.push(...parsed.key_points);
        if (Array.isArray(parsed.action_items)) parts.push(...parsed.action_items);
        if (typeof parsed.improved_text === "string") {
          parts.push(parsed.improved_text);
        }
      } else {
        parts.push(rawOutput);
      }
    } catch {
      parts.push(rawOutput);
    }
  }

  return {
    subjects,
    searchableText: parts.join("\n").toLowerCase(),
  };
}

function getLocalDayStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function getLocalDayEnd(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999
  );
}

function parseDateInput(dateStr, endOfDay = false) {
  if (!dateStr) return null;
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return null;
  return endOfDay
    ? new Date(year, month - 1, day, 23, 59, 59, 999)
    : new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Check whether an ISO timestamp falls within the selected date filter.
 *
 * @param {string} isoTimestamp
 * @param {{ dateRange?: string, customStartDate?: string, customEndDate?: string }} filters
 * @param {Date} [now]
 * @returns {boolean}
 */
export function matchesDateFilter(isoTimestamp, filters, now = new Date()) {
  const range = filters?.dateRange || "all";
  if (range === "all") return true;

  const entryDate = new Date(isoTimestamp);
  if (Number.isNaN(entryDate.getTime())) return false;

  const todayStart = getLocalDayStart(now);
  const todayEnd = getLocalDayEnd(now);

  if (range === "today") {
    return entryDate >= todayStart && entryDate <= todayEnd;
  }

  if (range === "7d") {
    const start = new Date(todayStart);
    start.setDate(start.getDate() - 6);
    return entryDate >= start && entryDate <= todayEnd;
  }

  if (range === "30d") {
    const start = new Date(todayStart);
    start.setDate(start.getDate() - 29);
    return entryDate >= start && entryDate <= todayEnd;
  }

  if (range === "custom") {
    const start = parseDateInput(filters.customStartDate, false);
    const end = parseDateInput(filters.customEndDate, true);
    if (start && entryDate < start) return false;
    if (end && entryDate > end) return false;
    return true;
  }

  return true;
}

/**
 * Filter history entries by search query, operation tab, and date range.
 *
 * @param {Array<Record<string, any>>} entries
 * @param {typeof DEFAULT_HISTORY_FILTERS} filters
 * @param {Date} [now]
 * @returns {Array<Record<string, any>>}
 */
export function filterHistoryEntries(entries, filters, now = new Date()) {
  if (!Array.isArray(entries)) return [];
  const query = (filters?.searchQuery || "").trim().toLowerCase();
  const operation = (filters?.operation || "all").toLowerCase();

  return entries.filter((entry) => {
    if (
      operation !== "all" &&
      (entry.operation || "").toLowerCase() !== operation
    ) {
      return false;
    }

    if (!matchesDateFilter(entry.created_at, filters, now)) {
      return false;
    }

    if (query) {
      const { searchableText } = extractSearchableHistoryText(entry);
      if (!searchableText.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Remove a deleted history entry by ID without altering remaining entries.
 *
 * @param {Array<Record<string, any>>} entries
 * @param {number} historyId
 * @returns {Array<Record<string, any>>}
 */
export function removeHistoryEntry(entries, historyId) {
  if (!Array.isArray(entries)) return [];
  return entries.filter((entry) => entry.id !== historyId);
}
