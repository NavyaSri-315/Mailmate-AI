import { useState } from "react";
import {
  createDraft,
  generateEmail,
  improveEmail,
  rewriteEmail,
  summarizeEmail,
} from "../api/emailApi";

export const OPERATIONS = [
  {
    id: "generate",
    label: "Generate",
    description: "Draft a complete email from a brief prompt and context.",
  },
  {
    id: "rewrite",
    label: "Rewrite",
    description: "Adapt an existing email to a different tone or style.",
  },
  {
    id: "summarize",
    label: "Summarize",
    description: "Extract a concise summary, key points, and action items.",
  },
  {
    id: "improve",
    label: "Improve",
    description: "Fix grammar, spelling, and clarity while keeping your voice.",
  },
];

const INITIAL_FORM = {
  prompt: "",
  emailText: "",
  tone: "professional",
  context: "",
  recipient: "",
  instructions: "",
};

export function useEmailWorkspace() {
  const [operation, setOperation] = useState("generate");
  const [form, setForm] = useState(INITIAL_FORM);
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState(null);
  const [result, setResult] = useState(null);
  const [editedResult, setEditedResult] = useState(null);

  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [savedDraft, setSavedDraft] = useState(null);
  const [saveDraftError, setSaveDraftError] = useState("");

  const selectOperation = (nextOp) => {
    if (isLoading || isSavingDraft || nextOp === operation) return;
    setOperation(nextOp);
    setForm(INITIAL_FORM);
    setValidationError("");
    setApiError(null);
    setResult(null);
    setEditedResult(null);
    setSavedDraft(null);
    setSaveDraftError("");
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError("");
  };

  const updateResultField = (field, value) => {
    setEditedResult((prev) => (prev ? { ...prev, [field]: value } : prev));
    if (savedDraft) setSavedDraft(null);
    if (saveDraftError) setSaveDraftError("");
  };

  const reset = () => {
    if (isLoading || isSavingDraft) return;
    setForm(INITIAL_FORM);
    setValidationError("");
    setApiError(null);
    setResult(null);
    setEditedResult(null);
    setSavedDraft(null);
    setSaveDraftError("");
  };

  const validate = () => {
    if (operation === "generate") {
      if (!form.prompt.trim()) {
        return "Please enter a prompt describing the email you want to generate.";
      }
      if (form.prompt.trim().length > 10000) {
        return "Prompt must be 10,000 characters or fewer.";
      }
      if (!form.tone.trim()) {
        return "Please select or enter a tone.";
      }
      return "";
    }

    if (!form.emailText.trim()) {
      return "Please enter the email text to process.";
    }
    const maxLen = operation === "summarize" ? 20000 : 15000;
    if (form.emailText.trim().length > maxLen) {
      return `Email text must be ${maxLen.toLocaleString()} characters or fewer.`;
    }
    if (operation === "rewrite" && !form.tone.trim()) {
      return "Please select a target tone.";
    }
    return "";
  };

  const submit = async () => {
    if (isLoading || isSavingDraft) return;

    const clientError = validate();
    if (clientError) {
      setValidationError(clientError);
      return;
    }

    setValidationError("");
    setApiError(null);
    setSavedDraft(null);
    setSaveDraftError("");
    setIsLoading(true);

    try {
      let data;
      if (operation === "generate") {
        const payload = {
          prompt: form.prompt.trim(),
          tone: form.tone.trim(),
        };
        if (form.context.trim()) payload.context = form.context.trim();
        if (form.recipient.trim()) payload.recipient = form.recipient.trim();
        data = await generateEmail(payload);
      } else if (operation === "rewrite") {
        const payload = {
          email_text: form.emailText.trim(),
          tone: form.tone.trim(),
        };
        if (form.instructions.trim()) {
          payload.instructions = form.instructions.trim();
        }
        data = await rewriteEmail(payload);
      } else if (operation === "summarize") {
        data = await summarizeEmail({ email_text: form.emailText.trim() });
      } else {
        data = await improveEmail({ email_text: form.emailText.trim() });
      }

      setResult({ operation, data });
      setEditedResult({ ...data });
    } catch (err) {
      setApiError({
        message: err.message || "An unexpected error occurred.",
        details: err.details || null,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveGeneratedDraft = async () => {
    if (isLoading || isSavingDraft || savedDraft) return;
    if (result?.operation !== "generate") return;

    const currentData = editedResult || result.data;
    const subject = currentData?.subject?.trim();
    const body = currentData?.body?.trim();
    if (!subject || !body) return;

    setIsSavingDraft(true);
    setSaveDraftError("");

    try {
      const payload = {
        title: subject.slice(0, 255),
        subject: subject.slice(0, 500),
        body,
        status: "draft",
      };
      if (form.recipient.trim()) {
        payload.recipient = form.recipient.trim().slice(0, 255);
      }
      if (form.tone.trim()) {
        payload.tone = form.tone.trim().slice(0, 50);
      }

      const created = await createDraft(payload);
      setSavedDraft(created);
    } catch (err) {
      setSaveDraftError(err.message || "Failed to save draft.");
    } finally {
      setIsSavingDraft(false);
    }
  };

  return {
    operation,
    form,
    isLoading,
    validationError,
    apiError,
    result,
    editedResult,
    isSavingDraft,
    savedDraft,
    saveDraftError,
    selectOperation,
    updateField,
    updateResultField,
    reset,
    submit,
    saveGeneratedDraft,
  };
}
