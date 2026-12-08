import { useState } from "react";
import {
  createDraft,
  enhancePrompt,
  generateEmail,
  improveEmail,
  regenerateEmail,
  selectGeneratedEmail,
  summarizeEmail,
} from "../api/emailApi";
import { DEFAULT_LANGUAGE } from "../utils/languages";
import {
  isPromptCompletelyReplaced,
  validateGeneratePrompt,
} from "../utils/promptEnhancement";
import { formatSummaryAsDraft } from "../utils/summaryDraft";
import { appendTranscribedText } from "../utils/voiceInput";
import {
  applyAlternativeSelection,
  getOriginalInputForSubmission,
} from "../utils/workspaceLayout";

export const OPERATIONS = [
  {
    id: "generate",
    label: "Generate",
    description: "Draft two distinct email alternatives and refine your choice.",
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
  language: DEFAULT_LANGUAGE,
  length: "Medium",
  detail: "Brief",
};

export function useEmailWorkspace() {
  const [operation, setOperation] = useState("generate");
  const [form, setForm] = useState(INITIAL_FORM);
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState(null);
  const [result, setResult] = useState(null);
  const [editedResult, setEditedResult] = useState(null);

  // Prompt enhancement & Undo state (single textarea)
  const [undoSnapshot, setUndoSnapshot] = useState(null);
  const [enhancedBaseline, setEnhancedBaseline] = useState(null);
  const [isEnhanced, setIsEnhanced] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState("");

  // Two-alternative selection & contextual regeneration state
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [modificationInstructions, setModificationInstructions] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenerateError, setRegenerateError] = useState("");

  // Dynamic workspace layout state
  const [isInputCollapsed, setIsInputCollapsed] = useState(false);
  const [submittedOriginalInput, setSubmittedOriginalInput] = useState("");

  // Save as Draft state
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [savedDraft, setSavedDraft] = useState(null);
  const [saveDraftError, setSaveDraftError] = useState("");

  const isBusy = isLoading || isEnhancing || isRegenerating || isSavingDraft;

  const clearEnhancementStates = () => {
    setUndoSnapshot(null);
    setEnhancedBaseline(null);
    setIsEnhanced(false);
    setEnhanceError("");
  };

  const clearResultStates = () => {
    setResult(null);
    setEditedResult(null);
    setSelectedIndex(null);
    setModificationInstructions("");
    setRegenerateError("");
    setSavedDraft(null);
    setSaveDraftError("");
  };

  const selectOperation = (nextOp) => {
    if (isBusy || nextOp === operation) return;
    setOperation(nextOp);
    setForm(INITIAL_FORM);
    setValidationError("");
    setApiError(null);
    setIsInputCollapsed(false);
    setSubmittedOriginalInput("");
    clearEnhancementStates();
    clearResultStates();
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError("");
    if (apiError) setApiError(null);
    if (field === "prompt") {
      if (enhanceError) setEnhanceError("");
      if (isEnhanced && isPromptCompletelyReplaced(enhancedBaseline, value)) {
        clearEnhancementStates();
      }
    }
  };

  const undoEnhancedPrompt = () => {
    if (isBusy || undoSnapshot === null) return;
    setForm((prev) => ({ ...prev, prompt: undoSnapshot }));
    clearEnhancementStates();
    if (validationError) setValidationError("");
  };

  const appendPromptTranscript = (transcript) => {
    setForm((prev) => ({
      ...prev,
      prompt: appendTranscribedText(prev.prompt, transcript),
    }));
    if (validationError) setValidationError("");
    if (enhanceError) setEnhanceError("");
  };

  const updateResultField = (field, value) => {
    setEditedResult((prev) => (prev ? { ...prev, [field]: value } : prev));
    if (savedDraft) setSavedDraft(null);
    if (saveDraftError) setSaveDraftError("");
  };

  const reset = () => {
    if (isBusy) return;
    setForm(INITIAL_FORM);
    setValidationError("");
    setApiError(null);
    setIsInputCollapsed(false);
    setSubmittedOriginalInput("");
    clearEnhancementStates();
    clearResultStates();
  };

  const expandInput = () => {
    setIsInputCollapsed(false);
    if (apiError) setApiError(null);
  };

  const hydrateTemplateResult = (templateResult) => {
    if (!templateResult?.data) return;
    setOperation("generate");
    setForm({
      ...INITIAL_FORM,
      tone: templateResult.tone || "professional",
      language: templateResult.language || DEFAULT_LANGUAGE,
      length: templateResult.length || "Medium",
    });
    setValidationError("");
    setApiError(null);
    clearEnhancementStates();
    clearResultStates();
    setResult({ operation: "generate_template", data: templateResult.data });
    setSelectedIndex(null);
    setEditedResult({
      subject: templateResult.data.subject,
      body: templateResult.data.body,
    });
    setSubmittedOriginalInput(templateResult.originalInput || "");
    setIsInputCollapsed(true);
  };

  const validate = () => {
    if (operation === "generate") {
      return validateGeneratePrompt(
        form.prompt,
        form.tone,
        "Please enter a prompt describing the email you want to generate."
      );
    }

    if (!form.emailText.trim()) {
      return "Please enter the email text to process.";
    }
    const maxLen = operation === "summarize" ? 20000 : 15000;
    if (form.emailText.trim().length > maxLen) {
      return `Email text must be ${maxLen.toLocaleString()} characters or fewer.`;
    }
    return "";
  };

  const enhanceCurrentPrompt = async () => {
    if (isBusy || operation !== "generate") return;

    const clientError = validateGeneratePrompt(
      form.prompt,
      form.tone,
      "Please enter a prompt before enhancing."
    );
    if (clientError) {
      setValidationError(clientError);
      return;
    }

    const originalSnapshot = form.prompt;
    setValidationError("");
    setEnhanceError("");
    setApiError(null);
    setIsEnhancing(true);

    try {
      const data = await enhancePrompt({
        prompt: originalSnapshot.trim(),
        tone: form.tone.trim(),
        language: form.language || DEFAULT_LANGUAGE,
        length: form.length || "Medium",
      });
      setUndoSnapshot(originalSnapshot);
      setEnhancedBaseline(data.enhanced_prompt);
      setIsEnhanced(true);
      setForm((prev) => ({ ...prev, prompt: data.enhanced_prompt }));
    } catch (err) {
      setEnhanceError(err.message || "Failed to enhance prompt.");
    } finally {
      setIsEnhancing(false);
    }
  };

  const submit = async () => {
    if (isBusy) return;

    const clientError = validate();
    if (clientError) {
      setValidationError(clientError);
      return;
    }

    const originalInputSnapshot = getOriginalInputForSubmission(
      operation,
      form,
      undoSnapshot
    );

    setValidationError("");
    setApiError(null);
    clearResultStates();
    setIsLoading(true);

    try {
      let data;
      if (operation === "generate") {
        const payload = {
          prompt: form.prompt.trim(),
          tone: form.tone.trim(),
          language: form.language || DEFAULT_LANGUAGE,
          length: form.length || "Medium",
        };
        data = await generateEmail(payload);
        setResult({ operation, data });
        setSelectedIndex(null);
        setEditedResult(null);
      } else if (operation === "summarize") {
        data = await summarizeEmail({
          email_text: form.emailText.trim(),
          language: form.language || DEFAULT_LANGUAGE,
          detail: form.detail || "Brief",
        });
        setResult({ operation, data });
        setEditedResult({ ...data });
      } else {
        data = await improveEmail({ email_text: form.emailText.trim() });
        setResult({ operation, data });
        setEditedResult({ ...data });
      }
      setSubmittedOriginalInput(originalInputSnapshot);
      setIsInputCollapsed(true);
    } catch (err) {
      setApiError({
        message: err.message || "An unexpected error occurred.",
        details: err.details || null,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const selectAlternative = async (index) => {
    if (isBusy || result?.operation !== "generate") return;
    const selection = applyAlternativeSelection(result.data, index);
    if (!selection) return;

    const { chosen, nextData } = selection;
    setSelectedIndex(0);
    setEditedResult({ subject: chosen.subject, body: chosen.body });
    setResult((prev) => (prev ? { ...prev, data: nextData } : prev));
    setSavedDraft(null);
    setSaveDraftError("");
    setRegenerateError("");

    try {
      await selectGeneratedEmail({
        history_id: result.data.history_id,
        subject: chosen.subject,
        body: chosen.body,
      });
    } catch {
      // Non-blocking: UI selection still works even if history sync fails
    }
  };

  const regenerateSelected = async () => {
    if (isBusy || result?.operation !== "generate" || selectedIndex === null) {
      return;
    }

    const instructions = modificationInstructions.trim();
    if (!instructions) {
      setRegenerateError("Please enter modification instructions before regenerating.");
      return;
    }

    const currentSubject = editedResult?.subject?.trim();
    const currentBody = editedResult?.body?.trim();
    if (!currentSubject || !currentBody) {
      setRegenerateError("Selected email subject and body cannot be empty.");
      return;
    }

    setRegenerateError("");
    setIsRegenerating(true);

    try {
      const payload = {
        history_id: result.data.history_id,
        original_prompt: form.prompt.trim(),
        selected_subject: currentSubject,
        selected_body: currentBody,
        modification_instructions: instructions,
        tone: form.tone.trim(),
        language: form.language || DEFAULT_LANGUAGE,
        length: form.length || "Medium",
      };

      const revised = await regenerateEmail(payload);
      setEditedResult({ subject: revised.subject, body: revised.body });
      setResult((prev) => {
        if (!prev?.data?.alternatives) return prev;
        const nextAlts = prev.data.alternatives.map((alt, idx) =>
          idx === selectedIndex
            ? { subject: revised.subject, body: revised.body }
            : alt
        );
        return {
          ...prev,
          data: { ...prev.data, alternatives: nextAlts },
        };
      });
      setModificationInstructions("");
      setSavedDraft(null);
      setSaveDraftError("");
    } catch (err) {
      setRegenerateError(err.message || "Failed to regenerate email.");
    } finally {
      setIsRegenerating(false);
    }
  };

  const saveGeneratedDraft = async () => {
    if (isBusy || savedDraft) return;

    let payload = null;
    if (
      result?.operation === "generate" ||
      result?.operation === "generate_template"
    ) {
      if (result.operation === "generate" && selectedIndex === null) return;
      const subject = editedResult?.subject?.trim();
      const body = editedResult?.body?.trim();
      if (!subject || !body) return;

      payload = {
        title: subject.slice(0, 255),
        subject: subject.slice(0, 500),
        body,
        status: "draft",
      };
      if (form.tone.trim()) {
        payload.tone = form.tone.trim().slice(0, 50);
      }
    } else if (result?.operation === "summarize") {
      if (!result.data?.summary?.trim()) return;
      payload = formatSummaryAsDraft({
        summaryData: result.data,
        originalEmailText: form.emailText,
      });
    } else {
      return;
    }

    setIsSavingDraft(true);
    setSaveDraftError("");

    try {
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
    isBusy,
    isEnhanced,
    canUndo: undoSnapshot !== null,
    isEnhancing,
    enhanceError,
    isInputCollapsed,
    submittedOriginalInput,
    validationError,
    apiError,
    result,
    editedResult,
    selectedIndex,
    modificationInstructions,
    isRegenerating,
    regenerateError,
    isSavingDraft,
    savedDraft,
    saveDraftError,
    selectOperation,
    updateField,
    undoEnhancedPrompt,
    appendPromptTranscript,
    enhanceCurrentPrompt,
    expandInput,
    hydrateTemplateResult,
    updateResultField,
    setModificationInstructions,
    selectAlternative,
    regenerateSelected,
    reset,
    submit,
    saveGeneratedDraft,
  };
}
