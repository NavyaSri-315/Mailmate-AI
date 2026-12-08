import { useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { checkHealth } from "../api/emailApi";
import BrandLogo from "../components/common/BrandLogo";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Workspace", end: true },
  { to: "/templates", label: "Templates", end: false },
  { to: "/drafts", label: "Drafts", end: false },
  { to: "/history", label: "History", end: false },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    checkHealth().catch(() => { });
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-nav-line bg-nav text-nav-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo variant="header" />
            <div className="leading-tight">
              <span className="block font-brand text-lg font-bold uppercase tracking-wide text-nav-ink sm:text-xl">
                Mailmate-AI
              </span>
              <span className="hidden text-[11px] text-nav-muted sm:block">
                Intelligent Email Assistant
              </span>
            </div>
          </div>

          <nav
            aria-label="Main navigation"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto pt-1 md:order-2 md:w-auto md:pt-0"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-all duration-150 ${isActive
                    ? "bg-surface text-nav shadow-xs"
                    : "text-nav-muted hover:bg-nav-hover hover:text-nav-ink"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {user && (
            <div className="order-2 flex items-center gap-2.5 md:order-3">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-xs font-semibold text-nav-ink"
                >
                  {(user.full_name || user.email || "U")
                    .trim()
                    .charAt(0)
                    .toUpperCase()}
                </span>
                <span className="hidden max-w-[140px] truncate text-xs font-medium text-nav-ink lg:inline">
                  {user.full_name || user.email}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-white/30 bg-transparent px-2.5 py-1 text-xs font-medium text-nav-ink transition-all duration-150 hover:bg-nav-hover active:scale-[0.98]"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
