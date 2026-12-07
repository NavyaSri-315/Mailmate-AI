import assert from "node:assert/strict";
import test from "node:test";
import { getEmailTextStats } from "./textStats.js";

test("handles empty and missing subject/body", () => {
  assert.deepEqual(getEmailTextStats(), { words: 0, characters: 0 });
  assert.deepEqual(getEmailTextStats({ subject: "", body: "" }), {
    words: 0,
    characters: 0,
  });
  assert.deepEqual(getEmailTextStats({ subject: "   ", body: "\n" }), {
    words: 0,
    characters: 5,
  });
});

test("counts words and characters including spaces across subject and body edits", () => {
  const initial = getEmailTextStats({
    subject: "Meeting",
    body: "Hello team",
  });
  assert.equal(initial.words, 3);
  assert.equal(initial.characters, "Meeting\nHello team".length);

  const edited = getEmailTextStats({
    subject: "Meeting Update",
    body: "Hello team, see you at 3 PM.",
  });
  assert.equal(edited.words, 9);
  assert.equal(
    edited.characters,
    "Meeting Update\nHello team, see you at 3 PM.".length
  );
});

test("counts words accurately for all six supported languages", () => {
  const samples = [
    {
      lang: "English",
      subject: "Leave Request",
      body: "Please approve my leave.",
      expectedWords: 6,
    },
    {
      lang: "Hindi",
      subject: "अवकाश अनुरोध",
      body: "कृपया दो दिन का अवकाश दें।",
      expectedWords: 8,
    },
    {
      lang: "Telugu",
      subject: "సెలవు అభ్యర్థన",
      body: "దయచేసి నాకు సెలవు ఇవ్వండి.",
      expectedWords: 6,
    },
    {
      lang: "Spanish",
      subject: "Solicitud de reunión",
      body: "Nos vemos mañana por la tarde.",
      expectedWords: 9,
    },
    {
      lang: "French",
      subject: "Demande de congé",
      body: "Merci de confirmer votre présence.",
      expectedWords: 8,
    },
    {
      lang: "German",
      subject: "Urlaubsantrag",
      body: "Bitte bestätigen Sie den Termin morgen.",
      expectedWords: 7,
    },
  ];

  for (const sample of samples) {
    const stats = getEmailTextStats({
      subject: sample.subject,
      body: sample.body,
    });
    assert.equal(
      stats.words,
      sample.expectedWords,
      `Failed word count for ${sample.lang}`
    );
    assert.equal(
      stats.characters,
      `${sample.subject}\n${sample.body}`.length,
      `Failed character count for ${sample.lang}`
    );
  }
});
