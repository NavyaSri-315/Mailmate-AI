import ModalBackdrop from "./ModalBackdrop";

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Delete",
  isBusy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <ModalBackdrop
      isOpen={isOpen}
      isDisabled={isBusy}
      onClose={onCancel}
      labelledBy="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-lg border border-line bg-surface p-6 shadow-md">
        <h2
          id="confirm-dialog-title"
          className="text-lg font-semibold text-ink"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm text-ink-muted">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBusy && (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            {isBusy ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
