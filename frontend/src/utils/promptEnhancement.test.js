import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  isPromptCompletelyReplaced,
  validateGeneratePrompt,
} from "./promptEnhancement.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("isPromptCompletelyReplaced keeps Undo on manual edits and clears on new/empty prompt", () => {
  const enhanced =
    "Write an email requesting a one-week extension for my assignment deadline. Politely explain the request and ask for approval.";

  // Small manual edit to enhanced prompt keeps undo snapshot active
  assert.equal(
    isPromptCompletelyReplaced(
      enhanced,
      "Write an email requesting a two-week extension for my assignment deadline. Politely explain the request and ask for approval."
    ),
    false
  );

  // Clearing the prompt clears undo snapshot
  assert.equal(isPromptCompletelyReplaced(enhanced, "   "), true);

  // Entering a completely new prompt clears undo snapshot
  assert.equal(
    isPromptCompletelyReplaced(
      enhanced,
      "Invite my team to lunch on Friday at noon near the main campus"
    ),
    true
  );
});

test("validateGeneratePrompt rejects blank or oversized prompts", () => {
  assert.equal(
    validateGeneratePrompt("   ", "professional", "Empty prompt"),
    "Empty prompt"
  );
  assert.equal(
    validateGeneratePrompt("a".repeat(10001), "professional", "Empty prompt"),
    "Prompt must be 10,000 characters or fewer."
  );
  assert.equal(
    validateGeneratePrompt("Valid prompt", "formal", "Empty prompt"),
    ""
  );
});

test("WorkspaceForm uses a single prompt textarea with Enhance Prompt and Undo", () => {
  const formPath = path.resolve(
    __dirname,
    "../components/workspace/WorkspaceForm.jsx"
  );
  const source = fs.readFileSync(formPath, "utf8");

  assert.equal(source.includes("ws-prompt"), true);
  assert.equal(source.includes("ws-enhanced-prompt"), false);
  assert.equal(source.includes("ws-recipient"), false);
  assert.equal(source.includes("ws-context"), false);
  assert.equal(source.includes("Enhance Prompt"), true);
  assert.equal(source.includes("Undo"), true);
  assert.equal(source.includes("Enhanced"), true);
  assert.equal(source.includes("Generate Email"), true);
});

test("useEmailWorkspace replaces prompt in-place, preserves exact undoSnapshot, and sends separate settings", () => {
  const hookPath = path.resolve(
    __dirname,
    "../hooks/useEmailWorkspace.js"
  );
  const source = fs.readFileSync(hookPath, "utf8");

  // Captures exact original prompt before trimming/calling API
  assert.equal(source.includes("const originalSnapshot = form.prompt;"), true);
  assert.equal(source.includes("setUndoSnapshot(originalSnapshot);"), true);
  assert.equal(
    source.includes("setForm((prev) => ({ ...prev, prompt: data.enhanced_prompt }));"),
    true
  );
  // Undo restores exact snapshot without calling API
  assert.equal(
    source.includes("setForm((prev) => ({ ...prev, prompt: undoSnapshot }));"),
    true
  );
  // Generate sends current textarea value plus separate tone, language, length
  assert.equal(source.includes("prompt: form.prompt.trim(),"), true);
  assert.equal(source.includes("tone: form.tone.trim(),"), true);
  assert.equal(source.includes("language: form.language || DEFAULT_LANGUAGE,"), true);
  assert.equal(source.includes('length: form.length || "Medium",'), true);
});
