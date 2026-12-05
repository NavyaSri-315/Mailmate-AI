export default function StatusBadge({ status }) {
  const styles =
    status === "online"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : status === "offline"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : "bg-slate-100 text-slate-600 border-slate-200";

  const label =
    status === "online"
      ? "API Connected"
      : status === "offline"
        ? "API Offline"
        : "Checking API...";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${styles}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "online"
            ? "bg-emerald-500"
            : status === "offline"
              ? "bg-rose-500"
              : "bg-slate-400"
        }`}
      />
      {label}
    </span>
  );
}
