import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="rounded-lg border border-line bg-surface p-8 text-center shadow-xs">
      <h1 className="text-2xl font-semibold text-ink">Page Not Found</h1>
      <p className="mt-2 text-sm text-ink-muted">
        The requested route does not exist.
      </p>
      <Link
        to="/"
        className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
      >
        Back to Workspace
      </Link>
    </section>
  );
}
