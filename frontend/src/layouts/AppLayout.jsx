import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { checkHealth } from "../api/emailApi";
import StatusBadge from "../components/StatusBadge";

const NAV_ITEMS = [
  { to: "/", label: "AI Workspace", end: true },
  { to: "/drafts", label: "Saved Drafts", end: false },
  { to: "/history", label: "History", end: false },
];

export default function AppLayout() {
  const [apiStatus, setApiStatus] = useState("checking");

  useEffect(() => {
    let active = true;
    checkHealth()
      .then(() => {
        if (active) setApiStatus("online");
      })
      .catch(() => {
        if (active) setApiStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              M
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight text-slate-900">
                Mailmate-AI
              </span>
              <span className="ml-2 hidden text-xs text-slate-500 sm:inline">
                Intelligent Email Assistant
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <StatusBadge status={apiStatus} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
