import OperationSelector from "../components/workspace/OperationSelector";
import ResultPanel from "../components/workspace/ResultPanel";
import WorkspaceForm from "../components/workspace/WorkspaceForm";
import { useEmailWorkspace } from "../hooks/useEmailWorkspace";

export default function WorkspacePage() {
  const {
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
  } = useEmailWorkspace();

  const isBusy = isLoading || isSavingDraft;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          AI Email Workspace
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Generate, rewrite, summarize, and polish academic, professional, and
          personal emails with Groq Cloud.
        </p>
      </div>

      <OperationSelector
        activeOperation={operation}
        onSelect={selectOperation}
        disabled={isBusy}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WorkspaceForm
          operation={operation}
          form={form}
          isLoading={isBusy}
          validationError={validationError}
          onChange={updateField}
          onSubmit={submit}
          onReset={reset}
        />

        <ResultPanel
          operation={operation}
          isLoading={isLoading}
          apiError={apiError}
          result={result}
          editedResult={editedResult}
          onEditResultField={updateResultField}
          isSavingDraft={isSavingDraft}
          savedDraft={savedDraft}
          saveDraftError={saveDraftError}
          onSaveDraft={saveGeneratedDraft}
        />
      </div>
    </div>
  );
}
