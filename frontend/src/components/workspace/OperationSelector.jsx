import { OPERATIONS } from "../../hooks/useEmailWorkspace";

export default function OperationSelector({
  activeOperation,
  onSelect,
  disabled,
}) {
  const current = OPERATIONS.find((op) => op.id === activeOperation);

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="AI Email Operations"
        className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-100/80 p-1.5 sm:grid-cols-4"
      >
        {OPERATIONS.map((op) => {
          const isActive = op.id === activeOperation;
          return (
            <button
              key={op.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={disabled}
              onClick={() => onSelect(op.id)}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                isActive
                  ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              }`}
            >
              {op.label}
            </button>
          );
        })}
      </div>

      {current && (
        <p className="text-sm text-slate-600">{current.description}</p>
      )}
    </div>
  );
}
