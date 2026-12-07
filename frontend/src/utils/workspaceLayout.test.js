import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  applyAlternativeSelection,
  formatCompactInputPreview,
  getOriginalInputForSubmission,
} from "./workspaceLayout.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("getOriginalInputForSubmission preserves original pre-enhancement prompt and email text", () => {
  assert.equal(
    getOriginalInputForSubmission(
      "generate",
      { prompt: "Enhanced prompt", emailText: "" },
      "raw prompt before enhance"
    ),
    "raw prompt before enhance"
  );
  assert.equal(
    getOriginalInputForSubmission(
      "generate",
      { prompt: "Direct prompt", emailText: "" },
      null
    ),
    "Direct prompt"
  );
  assert.equal(
    getOriginalInputForSubmission(
      "summarize",
      { prompt: "", emailText: "Line 1\nLine 2" },
      null
    ),
    "Line 1\nLine 2"
  );
  assert.equal(
    getOriginalInputForSubmission(
      "improve",
      { prompt: "", emailText: "Draft to improve" },
      null
    ),
    "Draft to improve"
  );
});

test("formatCompactInputPreview collapses whitespace and truncates long inputs", () => {
  assert.equal(formatCompactInputPreview("Hello\n\nworld"), "Hello world");
  const longText = "word ".repeat(40);
  const preview = formatCompactInputPreview(longText, 50);
  assert.equal(preview.length <= 50, true);
  assert.equal(preview.endsWith("…"), true);
});

test("ResultPanel shows full alternative subject and body without line-clamp truncation", () => {
  const panelPath = path.resolve(
    __dirname,
    "../components/workspace/ResultPanel.jsx"
  );
  const source = fs.readFileSync(panelPath, "utf8");

  assert.equal(source.includes("line-clamp-1"), false);
  assert.equal(source.includes("line-clamp-3"), false);
  assert.equal(source.includes("Select This Email"), true);
  assert.equal(source.includes("{selectedIndex === null && ("), true);
});

test("applyAlternativeSelection discards unselected alternative and keeps only chosen one", () => {
  const initialData = {
    history_id: 42,
    alternatives: [
      { subject: "Option A Subject", body: "Option A Body" },
      { subject: "Option B Subject", body: "Option B Body" },
    ],
  };

  const selection = applyAlternativeSelection(initialData, 1);
  assert.ok(selection);
  assert.equal(selection.chosen.subject, "Option B Subject");
  assert.equal(selection.nextData.alternatives.length, 1);
  assert.deepEqual(selection.nextData.alternatives, [
    { subject: "Option B Subject", body: "Option B Body" },
  ]);
  assert.equal(
    JSON.stringify(selection.nextData).includes("Option A Subject"),
    false
  );
});

test("WorkspacePage renders CompactInputPreview, full-width ResultPanel, and OriginalInputModal", () => {
  const pagePath = path.resolve(__dirname, "../pages/WorkspacePage.jsx");
  const source = fs.readFileSync(pagePath, "utf8");

  assert.equal(source.includes("CompactInputPreview"), true);
  assert.equal(source.includes("OriginalInputModal"), true);
  assert.equal(source.includes("showCollapsedLayout"), true);
});
