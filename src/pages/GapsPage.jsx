import { Link } from "react-router-dom";
import { useApp } from "../state/AppState";
import GapTimeline from "../components/GapTimeline";
import EmptyState from "../components/EmptyState";
import { gapDurationHours, formatHours } from "../lib/scheduler";

const ENERGY_EMOJI = { low: "😴", normal: "🙂", high: "🔥" };

export default function GapsPage() {
  const { gaps, addGap, removeGap } = useApp();
  const sorted = [...gaps].sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-ink">My Gaps</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Drag directly on the strip to carve out free time — no typing start/end times. Color = energy level.
          Have a class timetable instead? <Link to="/import" className="text-energy-normal hover:underline">Import it</Link>.
        </p>
      </header>

      <div className="mb-8 rounded-xl border border-panel-line bg-panel-surface p-5">
        <GapTimeline gaps={gaps} onCreate={(start, end, energy) => addGap({ start, end, energy })} />
      </div>

      {gaps.length === 0 ? (
        <EmptyState>No gaps yet — drag on the strip above to add your first one.</EmptyState>
      ) : (
        <div className="space-y-2">
          {sorted.map((g) => (
            <div
              key={g.id}
              className="flex items-center justify-between rounded-xl border border-panel-line bg-panel-surface px-4 py-3"
            >
              <span className="font-mono text-sm text-ink">{g.start} – {g.end}</span>
              <span className="text-sm text-ink-muted">
                {ENERGY_EMOJI[g.energy]} {g.energy} · {formatHours(gapDurationHours(g))}
              </span>
              <button onClick={() => removeGap(g.id)} className="text-ink-faint hover:text-pressure-high" title="Remove">
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
