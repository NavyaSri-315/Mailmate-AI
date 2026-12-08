import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import CompactInputPreview from "../components/workspace/CompactInputPreview";
import OperationSelector from "../components/workspace/OperationSelector";
import OriginalInputModal from "../components/workspace/OriginalInputModal";
import ResultPanel from "../components/workspace/ResultPanel";
import WorkspaceForm from "../components/workspace/WorkspaceForm";
import { useEmailWorkspace } from "../hooks/useEmailWorkspace";
import { useVoiceRecognition } from "../hooks/useVoiceRecognition";

export default function WorkspacePage() {
  const [isOriginalModalOpen, setIsOriginalModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    operation,
    form,
    isLoading,
    isBusy,
    isEnhanced,
    canUndo,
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
  } = useEmailWorkspace();

  const {
    voiceLanguage,
    isRecording,
    voiceError,
    setVoiceLanguage,
    toggleRecording,
  } = useVoiceRecognition({
    onTranscript: appendPromptTranscript,
    disabled: isBusy || operation !== "generate",
  });

  useEffect(() => {
    const templateResult = location.state?.templateResult;
    if (templateResult?.data) {
      hydrateTemplateResult(templateResult);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const showCollapsedLayout = Boolean(isInputCollapsed && result && !isLoading);

  const resultPanel = (
    <ResultPanel
      operation={operation}
      isLoading={isLoading}
      apiError={apiError}
      result={result}
      editedResult={editedResult}
      selectedIndex={selectedIndex}
      onSelectAlternative={selectAlternative}
      onEditResultField={updateResultField}
      modificationInstructions={modificationInstructions}
      onChangeModification={setModificationInstructions}
      onRegenerate={regenerateSelected}
      isRegenerating={isRegenerating}
      regenerateError={regenerateError}
      isSavingDraft={isSavingDraft}
      savedDraft={savedDraft}
      saveDraftError={saveDraftError}
      onSaveDraft={saveGeneratedDraft}
    />
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          AI Email Workspace
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Generate, summarize, and polish academic, professional, and
          personal emails.
        </p>
      </div>

      <OperationSelector
        activeOperation={operation}
        onSelect={selectOperation}
        disabled={isBusy}
      />

      {showCollapsedLayout ? (
        <div className="space-y-4">
          <CompactInputPreview
            operation={operation}
            originalInput={submittedOriginalInput}
            onOpenModal={() => setIsOriginalModalOpen(true)}
            onEditInput={expandInput}
          />
          {resultPanel}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <WorkspaceForm
            operation={operation}
            form={form}
            isLoading={isBusy}
            isGenerating={isLoading}
            isEnhanced={isEnhanced}
            canUndo={canUndo}
            isEnhancing={isEnhancing}
            enhanceError={enhanceError}
            voiceLanguage={voiceLanguage}
            isRecording={isRecording}
            voiceError={voiceError}
            onChangeVoiceLanguage={setVoiceLanguage}
            onToggleVoice={toggleRecording}
            validationError={validationError}
            onChange={updateField}
            onEnhance={enhanceCurrentPrompt}
            onUndo={undoEnhancedPrompt}
            onSubmit={submit}
            onReset={reset}
          />

          {resultPanel}
        </div>
      )}

      <OriginalInputModal
        isOpen={isOriginalModalOpen}
        operation={operation}
        originalInput={submittedOriginalInput}
        onClose={() => setIsOriginalModalOpen(false)}
      />
    </div>
  );
}
