import { useApp } from "../state/AppState";

export default function ThemeToggle() {
  const { theme, setTheme } = useApp();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="rounded-full border border-panel-line bg-panel-surface px-3 py-1.5 text-xs font-medium text-ink-muted shadow-sm transition-colors hover:text-ink"
    >
      {theme === "dark" ? "☀️ Bright" : "🌙 Dark"}
    </button>
  );
}
