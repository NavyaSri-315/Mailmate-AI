import { useEffect, useRef, useState } from "react";
import { DEFAULT_LANGUAGE } from "../utils/languages";
import {
  getSpeechRecognitionConstructor,
  getVoiceRecognitionCode,
  mapSpeechRecognitionError,
} from "../utils/voiceInput";

export function useVoiceRecognition({ onTranscript, disabled = false }) {
  const [voiceLanguage, setVoiceLanguage] = useState(DEFAULT_LANGUAGE);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if recognition already ended
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
  };

  useEffect(() => {
    if (disabled && isRecording) {
      stopRecording();
    }
  }, [disabled, isRecording]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const startRecording = () => {
    if (disabled || isRecording) return;

    const SpeechRecognition = getSpeechRecognitionConstructor(window);
    if (!SpeechRecognition) {
      setVoiceError(
        "Voice input is not supported in this browser. Please use Chrome or Edge, or type your prompt."
      );
      return;
    }

    setVoiceError("");

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = getVoiceRecognitionCode(voiceLanguage);
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const chunks = [];
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal && result[0]?.transcript) {
            chunks.push(result[0].transcript);
          }
        }
        const combined = chunks.join(" ").trim();
        if (!combined) {
          setVoiceError("No speech was detected. Please try speaking again.");
          return;
        }
        setVoiceError("");
        onTranscriptRef.current?.(combined);
      };

      recognition.onerror = (event) => {
        const message = mapSpeechRecognitionError(event?.error);
        if (message) {
          setVoiceError(message);
        }
        recognitionRef.current = null;
        setIsRecording(false);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      setIsRecording(true);
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsRecording(false);
      setVoiceError(
        "Unable to start voice recognition. Please check microphone permissions."
      );
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const updateVoiceLanguage = (nextLang) => {
    setVoiceLanguage(nextLang);
    if (voiceError) setVoiceError("");
  };

  return {
    voiceLanguage,
    isRecording,
    voiceError,
    setVoiceLanguage: updateVoiceLanguage,
    startRecording,
    stopRecording,
    toggleRecording,
    clearVoiceError: () => setVoiceError(""),
  };
}
