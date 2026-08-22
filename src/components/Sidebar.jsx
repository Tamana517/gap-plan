import { NavLink } from "react-router-dom";
import { useApp } from "../state/AppState";
import ThemeToggle from "./ThemeToggle";

const NAV = [
  { to: "/", label: "My Tasks", icon: "01", end: true },
  { to: "/gaps", label: "My Gaps", icon: "02" },
  { to: "/next", label: "Next Best Action", icon: "03" },
  { to: "/dashboard", label: "Dashboard", icon: "04" },
  { to: "/import", label: "Import Timetable", icon: "05" },
];

const BAND_LABEL = { high: "HIGH", mid: "MEDIUM", low: "LOW" };
const BAND_COLOR = { high: "text-pressure-high", mid: "text-pressure-mid", low: "text-pressure-low" };

export default function Sidebar() {
  const { globalPressure, loadDemoData, clearAll } = useApp();

  return (
    <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-panel-line bg-panel-surface md:flex">
      <div className="px-6 pt-7 pb-5">
        <div className="flex items-center gap-2">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-pressure-mid">
            <path d="M4 18 L9 9 L13 14 L20 4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="20" cy="4" r="2" fill="currentColor" />
          </svg>
          <span className="font-display text-lg font-semibold tracking-tight text-ink">GapPlan</span>
        </div>
        <p className="mt-1 text-xs text-ink-faint">turn free time into your next best action</p>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? "bg-panel-raised text-ink"
                  : "text-ink-muted hover:bg-panel-raised/60 hover:text-ink"
              }`
            }
          >
            <span className="font-mono text-[11px] text-ink-faint group-hover:text-ink-muted">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-panel-line px-4 py-4">
        <div className="mb-3 flex justify-end"><ThemeToggle /></div>
        <div className="rounded-xl border border-panel-line bg-panel-bg px-3 py-3">
          <div className="text-[10px] uppercase tracking-wider text-ink-faint">System pressure</div>
          <div
            className={`mt-1 font-mono text-lg font-semibold ${
              globalPressure ? BAND_COLOR[globalPressure.band] : "text-ink-faint"
            } ${globalPressure?.band === "high" ? "animate-pulseRing rounded-md" : ""}`}
          >
            {globalPressure ? `${BAND_LABEL[globalPressure.band]} · ${globalPressure.score}/100` : "—"}
          </div>
        </div>

        <button
          onClick={loadDemoData}
          className="mt-3 w-full rounded-lg bg-gradient-to-r from-energy-normal to-pressure-mid px-3 py-2 text-sm font-semibold text-panel-bg transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          ⚡ Load demo data
        </button>
        <button
          onClick={clearAll}
          className="mt-2 w-full rounded-lg border border-panel-line px-3 py-2 text-xs text-ink-faint transition-colors hover:text-ink"
        >
          Clear all data
        </button>
      </div>
    </aside>
  );
}
