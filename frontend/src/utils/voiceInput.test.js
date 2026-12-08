import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  appendTranscribedText,
  getSpeechRecognitionConstructor,
  getVoiceRecognitionCode,
  mapSpeechRecognitionError,
} from "./voiceInput.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("getSpeechRecognitionConstructor detects standard, webkit, and unsupported browsers", () => {
  const MockStandard = function () {};
  const MockWebkit = function () {};

  assert.equal(
    getSpeechRecognitionConstructor({ SpeechRecognition: MockStandard }),
    MockStandard
  );
  assert.equal(
    getSpeechRecognitionConstructor({ webkitSpeechRecognition: MockWebkit }),
    MockWebkit
  );
  assert.equal(getSpeechRecognitionConstructor({}), null);
});

test("getVoiceRecognitionCode maps all six supported languages and defaults to English", () => {
  assert.equal(getVoiceRecognitionCode("English"), "en-US");
  assert.equal(getVoiceRecognitionCode("Hindi"), "hi-IN");
  assert.equal(getVoiceRecognitionCode("Telugu"), "te-IN");
  assert.equal(getVoiceRecognitionCode("Spanish"), "es-ES");
  assert.equal(getVoiceRecognitionCode("French"), "fr-FR");
  assert.equal(getVoiceRecognitionCode("German"), "de-DE");
  assert.equal(getVoiceRecognitionCode("Unknown"), "en-US");
});

test("appendTranscribedText populates empty prompt and appends to existing text", () => {
  assert.equal(
    appendTranscribedText("", "I need 5 days leave for a wedding"),
    "I need 5 days leave for a wedding"
  );
  assert.equal(
    appendTranscribedText("Dear HOD,", "I need 5 days leave"),
    "Dear HOD, I need 5 days leave"
  );
  assert.equal(
    appendTranscribedText("Dear HOD, ", "I need 5 days leave"),
    "Dear HOD, I need 5 days leave"
  );
  assert.equal(appendTranscribedText("Existing prompt", "   "), "Existing prompt");
});

test("mapSpeechRecognitionError maps permission, empty speech, and device errors gracefully", () => {
  assert.match(mapSpeechRecognitionError("not-allowed"), /permission was denied/i);
  assert.match(mapSpeechRecognitionError("service-not-allowed"), /permission was denied/i);
  assert.match(mapSpeechRecognitionError("no-speech"), /No speech was detected/i);
  assert.match(mapSpeechRecognitionError("audio-capture"), /No microphone was found/i);
  assert.equal(mapSpeechRecognitionError("aborted"), "");
});

test("Voice controls are scoped exclusively to Workspace Generate and integrate with Enhance/Undo without auto-submit", () => {
  const formSource = fs.readFileSync(
    path.resolve(__dirname, "../components/workspace/WorkspaceForm.jsx"),
    "utf8"
  );
  const generateSectionEnd = formSource.indexOf('htmlFor="ws-email-text"');
  assert.ok(generateSectionEnd > 0);
  const generateSection = formSource.slice(0, generateSectionEnd);
  const summarizeImproveSection = formSource.slice(generateSectionEnd);

  assert.equal(generateSection.includes("ws-voice-mic"), true);
  assert.equal(generateSection.includes("ws-voice-language"), true);
  assert.equal(generateSection.includes("Listening..."), true);
  assert.equal(summarizeImproveSection.includes("ws-voice-mic"), false);
  assert.equal(summarizeImproveSection.includes("ws-voice-language"), false);

  const templatesSource = fs.readFileSync(
    path.resolve(__dirname, "../pages/TemplatesPage.jsx"),
    "utf8"
  );
  assert.equal(templatesSource.includes("ws-voice-mic"), false);
  assert.equal(templatesSource.includes("useVoiceRecognition"), false);

  const hookSource = fs.readFileSync(
    path.resolve(__dirname, "../hooks/useEmailWorkspace.js"),
    "utf8"
  );
  assert.equal(hookSource.includes("appendPromptTranscript"), true);
  assert.equal(hookSource.includes("appendTranscribedText(prev.prompt, transcript)"), true);
  // Transcribing does not auto-submit or auto-enhance; Enhance & Undo still work on form.prompt
  assert.equal(hookSource.includes("const originalSnapshot = form.prompt;"), true);
});
