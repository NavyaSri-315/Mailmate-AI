export default function AlertBanner({ type = "error", message, onDismiss }) {
  if (!message) return null;

  const isSuccess = type === "success";
  const styles = isSuccess
    ? "border-success/30 bg-success-soft text-success"
    : "border-danger/30 bg-danger-soft text-danger";

  return (
    <div
      role="alert"
      className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm shadow-2xs transition-all duration-150 ${styles}`}
    >
      <div className="flex items-center gap-2.5">
        {isSuccess ? (
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4 shrink-0"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
              clipRule="evenodd"
            />
          </svg>
        ) : (
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4 shrink-0"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
              clipRule="evenodd"
            />
          </svg>
        )}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-xs font-medium underline opacity-80 transition-opacity hover:opacity-100"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
