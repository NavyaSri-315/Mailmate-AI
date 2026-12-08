import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_HISTORY_FILTERS,
  filterHistoryEntries,
  HISTORY_OPERATION_TABS,
  removeHistoryEntry,
} from "./historyFilters.js";

// Reference "now": 2026-12-07T14:00:00 local time
const NOW = new Date(2026, 11, 7, 14, 0, 0, 0);

const SAMPLE_ENTRIES = [
  {
    id: 1,
    operation: "generate",
    input_text: "Schedule a Q4 roadmap sync",
    output_text: JSON.stringify({
      subject: "Q4 Roadmap Meeting",
      body: "Hi team, let us meet today at 4 PM.",
    }),
    created_at: new Date(2026, 11, 7, 9, 30, 0).toISOString(), // Today
  },
  {
    id: 2,
    operation: "generate",
    input_text: "Request internship feedback",
    output_text: JSON.stringify({
      alternatives: [
        { subject: "Internship Follow-up", body: "Dear Professor, following up." },
        { subject: "Quick Check-in", body: "Hello, checking in on my application." },
      ],
    }),
    created_at: new Date(2026, 11, 3, 12, 0, 0).toISOString(), // 4 days ago (within 7d)
  },
  {
    id: 3,
    operation: "summarize",
    input_text: "Long vendor contract thread about renewal terms.",
    output_text: JSON.stringify({
      summary: "Vendor renewal meeting summary",
      key_points: ["Price unchanged"],
      action_items: ["Sign before Dec 20"],
    }),
    created_at: new Date(2026, 10, 20, 10, 0, 0).toISOString(), // 17 days ago (within 30d)
  },
  {
    id: 4,
    operation: "improve",
    input_text: "Me wants leave for two day.",
    output_text: JSON.stringify({
      improved_text: "I would like to request two days of leave.",
      changes_summary: ["Fixed grammar"],
    }),
    created_at: new Date(2026, 9, 15, 10, 0, 0).toISOString(), // > 30 days ago
  },
];

test("operation tabs exclude Rewrite and filter each operation accurately", () => {
  assert.deepEqual(
    HISTORY_OPERATION_TABS.map((t) => t.id),
    ["all", "generate", "summarize", "improve"]
  );

  assert.equal(
    filterHistoryEntries(SAMPLE_ENTRIES, DEFAULT_HISTORY_FILTERS, NOW).length,
    4
  );
  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, operation: "generate" },
      NOW
    ).map((e) => e.id),
    [1, 2]
  );
  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, operation: "summarize" },
      NOW
    ).map((e) => e.id),
    [3]
  );
  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, operation: "improve" },
      NOW
    ).map((e) => e.id),
    [4]
  );
});

test("search filters case-insensitively by subject and email content", () => {
  // Search by subject (single JSON)
  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, searchQuery: "roadmap" },
      NOW
    ).map((e) => e.id),
    [1]
  );

  // Search by subject inside alternatives JSON (case-insensitive)
  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, searchQuery: "FOLLOW-UP" },
      NOW
    ).map((e) => e.id),
    [2]
  );

  // Search by email body / improved text
  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, searchQuery: "two days of leave" },
      NOW
    ).map((e) => e.id),
    [4]
  );

  // Empty search results
  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, searchQuery: "nonexistent-phrase" },
      NOW
    ),
    []
  );
});

test("date filters handle today, 7d, 30d, and custom date boundaries", () => {
  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, dateRange: "today" },
      NOW
    ).map((e) => e.id),
    [1]
  );

  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, dateRange: "7d" },
      NOW
    ).map((e) => e.id),
    [1, 2]
  );

  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      { ...DEFAULT_HISTORY_FILTERS, dateRange: "30d" },
      NOW
    ).map((e) => e.id),
    [1, 2, 3]
  );

  assert.deepEqual(
    filterHistoryEntries(
      SAMPLE_ENTRIES,
      {
        ...DEFAULT_HISTORY_FILTERS,
        dateRange: "custom",
        customStartDate: "2026-11-15",
        customEndDate: "2026-12-04",
      },
      NOW
    ).map((e) => e.id),
    [2, 3]
  );
});

test("combined search, operation, and date filters work together and reset cleanly", () => {
  // "meeting" appears in entry 1 (generate, today) and entry 3 (summarize, 17d ago)
  const combined = filterHistoryEntries(
    SAMPLE_ENTRIES,
    {
      ...DEFAULT_HISTORY_FILTERS,
      searchQuery: "meeting",
      operation: "generate",
      dateRange: "7d",
    },
    NOW
  );
  assert.deepEqual(
    combined.map((e) => e.id),
    [1]
  );

  // Resetting to DEFAULT_HISTORY_FILTERS restores all entries
  const reset = filterHistoryEntries(SAMPLE_ENTRIES, DEFAULT_HISTORY_FILTERS, NOW);
  assert.equal(reset.length, SAMPLE_ENTRIES.length);
});

test("removeHistoryEntry deletes only target entry while preserving filters", () => {
  const updated = removeHistoryEntry(SAMPLE_ENTRIES, 1);
  assert.deepEqual(
    updated.map((e) => e.id),
    [2, 3, 4]
  );

  const filtered = filterHistoryEntries(
    updated,
    { ...DEFAULT_HISTORY_FILTERS, operation: "generate", dateRange: "7d" },
    NOW
  );
  assert.deepEqual(
    filtered.map((e) => e.id),
    [2]
  );
});

test("HistoryPage top-right ID bar searches by History ID instead of Draft ID", () => {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const historyPageSource = fs.readFileSync(
    path.resolve(__dirname, "../pages/HistoryPage.jsx"),
    "utf8"
  );
  assert.equal(historyPageSource.includes("Search by History ID..."), true);
  assert.equal(historyPageSource.includes("Filter by Draft ID..."), false);
  assert.equal(historyPageSource.includes("applyHistoryFilter"), true);
  assert.match(historyPageSource, />\s*Search\s*<\/button>/);
});
