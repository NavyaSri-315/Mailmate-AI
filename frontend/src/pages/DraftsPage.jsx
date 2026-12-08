import { useState } from "react";
import AlertBanner from "../components/common/AlertBanner";
import ConfirmDialog from "../components/common/ConfirmDialog";
import Pagination from "../components/common/Pagination";
import DraftModal from "../components/drafts/DraftModal";
import { useDrafts } from "../hooks/useDrafts";
import { formatUtcDate } from "../utils/dateFormat";

export default function DraftsPage() {
  const {
    items,
    totalCount,
    skip,
    limit,
    isLoading,
    isSubmitting,
    error,
    feedback,
    setError,
    setFeedback,
    fetchDrafts,
    fetchDraftById,
    createDraft,
    updateDraft,
    deleteDraft,
  } = useDrafts({ limit: 10 });

  const [modalState, setModalState] = useState(null); // { mode, draft }
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openDraft = async (draftId, mode) => {
    try {
      const fresh = await fetchDraftById(draftId);
      setModalState({ mode, draft: fresh });
    } catch (err) {
      setError(err.message || "Could not load draft.");
    }
  };

  const handleSave = async (payload) => {
    if (!modalState) return;
    if (modalState.mode === "create") {
      const created = await createDraft(payload);
      if (created) setModalState(null);
    } else if (modalState.mode === "edit" && modalState.draft) {
      const updated = await updateDraft(modalState.draft.id, payload);
      if (updated) setModalState(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const ok = await deleteDraft(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Saved Drafts
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Create, review, edit, and manage your saved email drafts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ mode: "create", draft: null })}
          className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-accent-hover"
        >
          + New Draft
        </button>
      </div>

      <AlertBanner
        type="error"
        message={error}
        onDismiss={() => setError("")}
      />
      <AlertBanner
        type="success"
        message={feedback}
        onDismiss={() => setFeedback("")}
      />

      <section className="rounded-lg border border-line bg-surface p-5 shadow-xs">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <span className="h-7 w-7 animate-spin rounded-full border-3 border-accent-soft border-t-accent" />
            <p className="text-sm text-ink-muted">Loading drafts...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line bg-surface-muted/70 p-10 text-center">
            <p className="text-sm font-medium text-ink">
              No saved drafts yet
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Click &ldquo;+ New Draft&rdquo; to create your first email draft.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Mobile card layout */}
            <div className="space-y-3 md:hidden">
              {items.map((draft) => (
                <div
                  key={draft.id}
                  onClick={() => openDraft(draft.id, "view")}
                  className="cursor-pointer rounded-lg border border-line bg-surface p-4 transition-colors hover:border-accent/40 hover:bg-surface-muted/60"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">
                      {draft.subject || draft.title || `Draft #${draft.id}`}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {draft.recipient || "No recipient"} ·{" "}
                      {formatUtcDate(draft.updated_at)}
                    </p>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-ink-muted">
                    {draft.body}
                  </p>
                  <div
                    className="mt-3 flex items-center justify-end gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openDraft(draft.id, "view")}
                      className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => openDraft(draft.id, "edit")}
                      className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(draft)}
                      className="rounded-md border border-danger/30 bg-surface px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger-soft"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table layout */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    <th className="py-3 pr-4">Subject / Title</th>
                    <th className="py-3 pr-4">Recipient</th>
                    <th className="py-3 pr-4">Last Updated</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {items.map((draft) => (
                    <tr
                      key={draft.id}
                      onClick={() => openDraft(draft.id, "view")}
                      className="cursor-pointer transition-colors hover:bg-surface-muted/70"
                    >
                      <td className="py-3.5 pr-4">
                        <span className="font-medium text-ink">
                          {draft.subject || draft.title || `Draft #${draft.id}`}
                        </span>
                        <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-ink-muted">
                          {draft.body}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-ink-muted">
                        {draft.recipient || "—"}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-ink-muted">
                        {formatUtcDate(draft.updated_at)}
                      </td>
                      <td
                        className="py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDraft(draft.id, "view")}
                            className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openDraft(draft.id, "edit")}
                            className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(draft)}
                            className="rounded-md border border-danger/30 bg-surface px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger-soft"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              skip={skip}
              limit={limit}
              totalCount={totalCount}
              isLoading={isLoading}
              onPageChange={fetchDrafts}
            />
          </div>
        )}
      </section>

      {modalState && (
        <DraftModal
          key={`${modalState.mode}-${modalState.draft?.id || "new"}`}
          mode={modalState.mode}
          draft={modalState.draft}
          isBusy={isSubmitting}
          onClose={() => setModalState(null)}
          onSwitchToEdit={() =>
            setModalState((prev) => (prev ? { ...prev, mode: "edit" } : null))
          }
          onSave={handleSave}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Draft"
        message={`Are you sure you want to delete "${
          deleteTarget?.subject ||
          deleteTarget?.title ||
          `Draft #${deleteTarget?.id}`
        }"? This action cannot be undone.`}
        isBusy={isSubmitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
