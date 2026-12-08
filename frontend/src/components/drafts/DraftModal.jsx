import { useState } from "react";
import { formatUtcDate } from "../../utils/dateFormat";
import ModalBackdrop from "../common/ModalBackdrop";
import CopyButton from "../CopyButton";

const STATUS_OPTIONS = ["draft", "ready", "sent", "archived"];

function buildInitialForm(draft) {
  return {
    title: draft?.title || "",
    subject: draft?.subject || "",
    body: draft?.body || "",
    recipient: draft?.recipient || "",
    tone: draft?.tone || "",
    category: draft?.category || "",
    status: draft?.status || "draft",
  };
}

export default function DraftModal({
  mode, // "create" | "view" | "edit"
  draft,
  isBusy,
  onClose,
  onSwitchToEdit,
  onSave,
}) {
  const [form, setForm] = useState(() => buildInitialForm(draft));
  const [validationError, setValidationError] = useState("");

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isBusy) return;

    const cleanBody = form.body.trim();
    if (!cleanBody) {
      setValidationError("Email body is required and cannot be blank.");
      return;
    }

    if (mode === "create") {
      const payload = { body: cleanBody, status: form.status || "draft" };
      if (form.title.trim()) payload.title = form.title.trim();
      if (form.subject.trim()) payload.subject = form.subject.trim();
      if (form.recipient.trim()) payload.recipient = form.recipient.trim();
      if (form.tone.trim()) payload.tone = form.tone.trim();
      if (form.category.trim()) payload.category = form.category.trim();
      await onSave(payload);
      return;
    }

    // Build partial PATCH payload for edit mode
    const patch = {};
    const fields = [
      ["title", form.title.trim() || null],
      ["subject", form.subject.trim() || null],
      ["body", cleanBody],
      ["recipient", form.recipient.trim() || null],
      ["tone", form.tone.trim() || null],
      ["category", form.category.trim() || null],
      ["status", form.status || "draft"],
    ];

    for (const [key, nextVal] of fields) {
      const prevVal = draft?.[key] ?? null;
      if (nextVal !== prevVal) {
        patch[key] = nextVal;
      }
    }

    if (Object.keys(patch).length === 0) {
      setValidationError("No changes were made.");
      return;
    }

    await onSave(patch);
  };

  const heading =
    mode === "create"
      ? "New Email Draft"
      : mode === "edit"
        ? `Edit Draft #${draft?.id}`
        : draft?.title || draft?.subject || `Draft #${draft?.id}`;

  return (
    <ModalBackdrop
      isOpen
      isDisabled={isBusy}
      onClose={onClose}
      labelledBy="draft-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-line bg-surface p-6 shadow-md">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2
              id="draft-modal-title"
              className="text-lg font-semibold text-ink"
            >
              {heading}
            </h2>
            {draft && (
              <p className="mt-0.5 text-xs text-ink-muted">
                Last updated {formatUtcDate(draft.updated_at)}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            Close
          </button>
        </div>

        {mode === "view" ? (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-surface-muted p-4 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs font-medium text-ink-muted">Subject</span>
                <p className="font-medium text-ink">
                  {draft?.subject || "—"}
                </p>
              </div>
              <div>
                <span className="text-xs font-medium text-ink-muted">Recipient</span>
                <p className="text-ink">{draft?.recipient || "—"}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-ink-muted">Status</span>
                <p className="capitalize text-ink">{draft?.status}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-ink-muted">Tone / Category</span>
                <p className="text-ink">
                  {[draft?.tone, draft?.category].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-line bg-surface p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  Body
                </span>
                <CopyButton text={draft?.body || ""} label="Copy Body" />
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {draft?.body}
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
              >
                Close
              </button>
              <button
                type="button"
                onClick={onSwitchToEdit}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Edit Draft
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Title <span className="text-xs text-ink-muted">(optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={255}
                  value={form.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                  disabled={isBusy}
                  placeholder="e.g., Q4 Follow-up"
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => handleChange("status", e.target.value)}
                  disabled={isBusy}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm capitalize text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink">
                Subject <span className="text-xs text-ink-muted">(optional)</span>
              </label>
              <input
                type="text"
                maxLength={500}
                value={form.subject}
                onChange={(e) => handleChange("subject", e.target.value)}
                disabled={isBusy}
                placeholder="Email subject line"
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Recipient
                </label>
                <input
                  type="text"
                  maxLength={255}
                  value={form.recipient}
                  onChange={(e) => handleChange("recipient", e.target.value)}
                  disabled={isBusy}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Tone
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={form.tone}
                  onChange={(e) => handleChange("tone", e.target.value)}
                  disabled={isBusy}
                  placeholder="professional"
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Category
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={form.category}
                  onChange={(e) => handleChange("category", e.target.value)}
                  disabled={isBusy}
                  placeholder="work, academic..."
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-ink">
                Email Body <span className="text-danger">*</span>
              </label>
              <textarea
                rows={7}
                value={form.body}
                onChange={(e) => handleChange("body", e.target.value)}
                disabled={isBusy}
                placeholder="Write your email content here..."
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            {validationError && (
              <div
                role="alert"
                className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-sm text-warning"
              >
                {validationError}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={onClose}
                className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                {isBusy && (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                )}
                {mode === "create" ? "Create Draft" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalBackdrop>
  );
}
