import { Suspense, lazy } from "react";
import { Routes, Route, Navigate, NavLink } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import ThemeToggle from "./components/ThemeToggle";

const TasksPage = lazy(() => import("./pages/TasksPage"));
const GapsPage = lazy(() => import("./pages/GapsPage"));
const NextActionPage = lazy(() => import("./pages/NextActionPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const ImportPage = lazy(() => import("./pages/ImportPage"));


const MOBILE_NAV = [
  ["/", "Tasks", "01"],
  ["/gaps", "Gaps", "02"],
  ["/next", "Next", "03"],
  ["/dashboard", "Stats", "04"],
  ["/import", "Import", "05"],
];

function MobileNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex border-t border-panel-line bg-panel-surface/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {MOBILE_NAV.map(([to, label, icon]) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] ${
              isActive ? "text-ink" : "text-ink-faint"
            }`
          }
        >
          <span className="font-mono text-[9px]">{icon}</span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function PageLoader() {
  return (
    <div className="mx-auto flex min-h-[40vh] max-w-3xl items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-ink-muted">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-energy-normal" />
        Building your plan…
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="flex min-h-screen w-full overflow-hidden bg-panel-bg font-body text-ink">
      <Sidebar />
      <main className="min-w-0 flex-1 overflow-y-auto px-4 py-4 pb-24 sm:px-6 sm:py-6 sm:pb-8 lg:px-8">
        <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between gap-2 md:hidden">
          <span className="text-xs font-medium text-ink-faint">GapPlan</span>
          <ThemeToggle />
        </div>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<TasksPage />} />
            <Route path="/gaps" element={<GapsPage />} />
            <Route path="/next" element={<NextActionPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <MobileNav />
    </div>
  );
}
