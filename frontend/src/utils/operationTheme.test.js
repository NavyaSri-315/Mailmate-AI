import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { getOperationTheme, OPERATION_THEMES } from "./operationTheme.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("OPERATION_THEMES defines exact hex colours for generate, summarize, and improve", () => {
  assert.deepEqual(OPERATION_THEMES.generate.colors, {
    primary: "#5A3B9C",
    lightTint: "#E8DEFF",
    darkAccent: "#3B256B",
  });
  assert.deepEqual(OPERATION_THEMES.summarize.colors, {
    primary: "#3476B9",
    lightTint: "#E8F1FC",
    darkAccent: "#24568B",
  });
  assert.deepEqual(OPERATION_THEMES.improve.colors, {
    primary: "#003B5C",
    lightTint: "#E6F0F5",
    darkAccent: "#002940",
  });
});

test("index.css defines all nine centralized mode accent variables", () => {
  const cssPath = path.resolve(__dirname, "../index.css");
  const css = fs.readFileSync(cssPath, "utf8");

  const expectedVars = [
    "--color-mode-generate: #5A3B9C;",
    "--color-mode-generate-soft: #E8DEFF;",
    "--color-mode-generate-dark: #3B256B;",
    "--color-mode-summarize: #3476B9;",
    "--color-mode-summarize-soft: #E8F1FC;",
    "--color-mode-summarize-dark: #24568B;",
    "--color-mode-improve: #003B5C;",
    "--color-mode-improve-soft: #E6F0F5;",
    "--color-mode-improve-dark: #002940;",
  ];

  for (const decl of expectedVars) {
    assert.equal(css.includes(decl), true, `Missing ${decl} in index.css`);
  }
});

test("getOperationTheme returns distinct mode tokens and maps generate_template to generate", () => {
  const gen = getOperationTheme("generate");
  const tpl = getOperationTheme("generate_template");
  const sum = getOperationTheme("summarize");
  const imp = getOperationTheme("improve");

  assert.equal(tpl, gen);
  assert.notEqual(gen.primaryButton, sum.primaryButton);
  assert.notEqual(sum.primaryButton, imp.primaryButton);
  assert.notEqual(gen.primaryButton, imp.primaryButton);
  assert.notEqual(gen.tabActive, sum.tabActive);
  assert.notEqual(sum.tabActive, imp.tabActive);
  assert.notEqual(gen.tabInactive, sum.tabInactive);
  assert.notEqual(sum.tabInactive, imp.tabInactive);
});

test("workspace and history components use centralized operationTheme tokens", () => {
  const files = [
    "../components/workspace/OperationSelector.jsx",
    "../components/workspace/WorkspaceForm.jsx",
    "../components/workspace/ResultPanel.jsx",
    "../components/workspace/CompactInputPreview.jsx",
    "../components/workspace/OriginalInputModal.jsx",
    "../pages/HistoryPage.jsx",
    "../components/history/HistoryDetailModal.jsx",
  ];

  for (const relPath of files) {
    const absPath = path.resolve(__dirname, relPath);
    const source = fs.readFileSync(absPath, "utf8");
    assert.equal(
      source.includes("operationTheme"),
      true,
      `${relPath} should import centralized operationTheme`
    );
  }
});
