export default function EmptyState({ children }) {
  return (
    <div className="rounded-xl border border-dashed border-panel-line bg-panel-surface/50 px-6 py-10 text-center text-sm text-ink-muted">
      {children}
    </div>
  );
}
