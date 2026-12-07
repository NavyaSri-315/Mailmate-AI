import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { EMAIL_TEMPLATES } from "../data/emailTemplates.js";
import {
  buildTemplateGenerationPrompt,
  formatTemplateOriginalInput,
  validateTemplateContext,
} from "./templatePrompt.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("EMAIL_TEMPLATES includes all required categories with complete metadata and placeholders", () => {
  const requiredNames = [
    "Leave Request",
    "Internship Application",
    "Job Application",
    "Meeting Request",
    "Apology Email",
    "Complaint Email",
    "Thank You Email",
    "Project Submission",
    "Follow-up Email",
    "Permission Request",
    "Recommendation Request",
    "Event Invitation",
  ];

  const names = EMAIL_TEMPLATES.map((t) => t.name);
  for (const required of requiredNames) {
    assert.equal(names.includes(required), true, `Missing template: ${required}`);
  }

  for (const template of EMAIL_TEMPLATES) {
    assert.ok(template.id);
    assert.ok(template.description);
    assert.ok(template.purpose);
    assert.ok(template.sampleSubject);
    assert.ok(template.sampleBody);
    assert.equal(
      template.sampleSubject.includes("[") || template.sampleBody.includes("["),
      true,
      `Template ${template.name} should contain contextual placeholders`
    );
    const wordCount = template.sampleBody.trim().split(/\s+/).length;
    assert.equal(
      wordCount >= 80,
      true,
      `Template ${template.name} should have a medium-length body (got ${wordCount} words)`
    );
  }
});

test("validateTemplateContext rejects blank or oversized context", () => {
  assert.notEqual(validateTemplateContext("   "), "");
  assert.notEqual(validateTemplateContext("a".repeat(5001)), "");
  assert.equal(validateTemplateContext("Need 3 days leave for sister wedding"), "");
});

test("buildTemplateGenerationPrompt combines template structure, user context, and accuracy rules", () => {
  const leaveTemplate = EMAIL_TEMPLATES.find((t) => t.id === "leave-request");
  const prompt = buildTemplateGenerationPrompt({
    template: leaveTemplate,
    userContext: "Need 3 days leave from Dec 10 to Dec 12 for sister wedding.",
  });

  assert.equal(prompt.includes("Leave Request"), true);
  assert.equal(prompt.includes(leaveTemplate.purpose), true);
  assert.equal(prompt.includes(leaveTemplate.sampleSubject), true);
  assert.equal(
    prompt.includes("Need 3 days leave from Dec 10 to Dec 12 for sister wedding."),
    true
  );
  assert.equal(prompt.includes("NEVER invent dates, durations, recipient names"), true);

  const originalInput = formatTemplateOriginalInput({
    templateName: leaveTemplate.name,
    userContext: "Need 3 days leave",
  });
  assert.equal(originalInput.includes("Template: Leave Request"), true);
  assert.equal(originalInput.includes("Need 3 days leave"), true);
});

test("Navigation and routing wire Templates and TemplatesPage uses single-output template API", () => {
  const layoutSource = fs.readFileSync(
    path.resolve(__dirname, "../layouts/AppLayout.jsx"),
    "utf8"
  );
  assert.equal(layoutSource.includes('"Workspace"'), true);
  assert.equal(layoutSource.includes('"Templates"'), true);
  assert.equal(layoutSource.includes('"Drafts"'), true);
  assert.equal(layoutSource.includes('"History"'), true);

  const routesSource = fs.readFileSync(
    path.resolve(__dirname, "../routes/AppRoutes.jsx"),
    "utf8"
  );
  assert.equal(routesSource.includes('path="/templates"'), true);
  assert.equal(routesSource.includes("TemplatesPage"), true);

  const pageSource = fs.readFileSync(
    path.resolve(__dirname, "../pages/TemplatesPage.jsx"),
    "utf8"
  );
  assert.equal(pageSource.includes("generateTemplateEmail"), true);
  assert.equal(pageSource.includes('navigate("/"'), true);
  assert.equal(pageSource.includes("Use Template"), true);

  const panelSource = fs.readFileSync(
    path.resolve(__dirname, "../components/workspace/ResultPanel.jsx"),
    "utf8"
  );
  assert.equal(panelSource.includes('operation === "generate_template"'), true);
  assert.equal(panelSource.includes("TemplateResultView"), true);

  const hookSource = fs.readFileSync(
    path.resolve(__dirname, "../hooks/useEmailWorkspace.js"),
    "utf8"
  );
  assert.equal(hookSource.includes('operation: "generate_template"'), true);
  assert.equal(hookSource.includes('result?.operation === "generate_template"'), true);
});
