import { OPERATIONS } from "../../hooks/useEmailWorkspace";
import { getOperationTheme } from "../../utils/operationTheme";
import OperationIcon from "./OperationIcon";

export default function OperationSelector({
  activeOperation,
  onSelect,
  disabled,
}) {
  const current = OPERATIONS.find((op) => op.id === activeOperation);
  const currentTheme = getOperationTheme(activeOperation);

  return (
    <div className="space-y-2.5">
      <div
        role="tablist"
        aria-label="AI Email Operations"
        className="grid grid-cols-1 gap-2 rounded-xl border border-line bg-surface-muted p-1.5 sm:grid-cols-3"
      >
        {OPERATIONS.map((op) => {
          const isActive = op.id === activeOperation;
          const theme = getOperationTheme(op.id);
          return (
            <button
              key={op.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={disabled}
              onClick={() => onSelect(op.id)}
              className={`group relative inline-flex w-full min-w-0 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-center text-sm font-medium transition-all duration-150 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${isActive ? theme.tabActive : theme.tabInactive
                }`}
            >
              <OperationIcon
                operation={op.id}
                className={`h-4 w-4 shrink-0 transition-colors duration-150 ${isActive ? theme.tabIconActive : theme.tabIconInactive
                  }`}
              />
              <span>{op.label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-1 left-1/2 h-0.5 w-10 -translate-x-1/2 rounded-full ${theme.tabIndicator}`}
                />
              )}
            </button>
          );
        })}
      </div>

      {current && (
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 shrink-0 rounded-full ${currentTheme.bulletDot}`}
          />
          <span>{current.description}</span>
        </p>
      )}
    </div>
  );
}
