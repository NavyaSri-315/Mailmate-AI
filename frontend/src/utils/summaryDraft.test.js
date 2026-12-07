import assert from "node:assert/strict";
import test from "node:test";
import {
  extractSubjectFromEmailText,
  formatSummaryAsDraft,
} from "./summaryDraft.js";

test("extracts original Subject header when present and falls back to Email Summary", () => {
  assert.equal(
    extractSubjectFromEmailText("Subject: Q4 Budget Review\nHi team..."),
    "Q4 Budget Review"
  );
  assert.equal(extractSubjectFromEmailText("Hi team, please review."), "");

  const withSubject = formatSummaryAsDraft({
    summaryData: { summary: "Budget approved.", key_points: ["Q4 OK"], action_items: [] },
    originalEmailText: "Subject: Q4 Budget Review\n\nAll approved.",
  });
  assert.equal(withSubject.subject, "Summary: Q4 Budget Review");

  const withoutSubject = formatSummaryAsDraft({
    summaryData: { summary: "Budget approved.", key_points: [], action_items: [] },
    originalEmailText: "All approved.",
  });
  assert.equal(withoutSubject.subject, "Email Summary");
  assert.equal(withoutSubject.title, "Email Summary");
});

test("preserves summary headings, key points, and action items formatting", () => {
  const draft = formatSummaryAsDraft({
    summaryData: {
      summary: "Project kickoff confirmed for Monday.",
      key_points: ["Scope finalized", "Team assigned"],
      action_items: ["Send calendar invite"],
    },
    originalEmailText: "Plain email without subject",
  });

  assert.equal(draft.category, "summary");
  assert.equal(draft.status, "draft");
  assert.equal(
    draft.body,
    [
      "Summary:\nProject kickoff confirmed for Monday.",
      "Key Points:\n- Scope finalized\n- Team assigned",
      "Action Items:\n- Send calendar invite",
    ].join("\n\n")
  );
});
