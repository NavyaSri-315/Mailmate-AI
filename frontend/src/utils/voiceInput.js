import { DEFAULT_LANGUAGE } from "./languages.js";

export const VOICE_LANGUAGE_CODES = {
  English: "en-US",
  Hindi: "hi-IN",
  Telugu: "te-IN",
  Spanish: "es-ES",
  French: "fr-FR",
  German: "de-DE",
};

/**
 * Return the browser SpeechRecognition constructor if supported, else null.
 * @param {any} [win]
 */
export function getSpeechRecognitionConstructor(win = globalThis) {
  if (!win) return null;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

/**
 * Map an application language name to a BCP-47 speech recognition code.
 * Defaults to English ("en-US").
 * @param {string} [language]
 */
export function getVoiceRecognitionCode(language = DEFAULT_LANGUAGE) {
  return (
    VOICE_LANGUAGE_CODES[language] || VOICE_LANGUAGE_CODES[DEFAULT_LANGUAGE]
  );
}

/**
 * Append recognized speech to existing prompt text without overwriting it.
 * @param {string} existingText
 * @param {string} transcript
 */
export function appendTranscribedText(existingText, transcript) {
  const cleanedTranscript = (transcript || "").trim();
  if (!cleanedTranscript) {
    return existingText || "";
  }
  const current = existingText || "";
  if (!current.trim()) {
    return cleanedTranscript;
  }
  const separator = /\s$/.test(current) ? "" : " ";
  return `${current}${separator}${cleanedTranscript}`;
}

/**
 * Map Web Speech API error codes to user-friendly messages.
 * @param {string} errorCode
 */
export function mapSpeechRecognitionError(errorCode) {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Please allow microphone access in your browser settings.";
    case "no-speech":
      return "No speech was detected. Please try speaking again.";
    case "audio-capture":
      return "No microphone was found. Please check your audio input device.";
    case "network":
      return "Voice recognition encountered a network error. Please try again.";
    case "aborted":
      return "";
    default:
      return "Voice recognition failed. Please try again or type your prompt.";
  }
}
