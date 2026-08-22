import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { useApp } from "../state/AppState";
import EmptyState from "../components/EmptyState";

function dayLabel(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short" });
}

export default function DashboardPage() {
  const { history } = useApp();

  if (history.length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <header className="mb-6">
          <h1 className="font-display text-2xl font-semibold text-ink">Dashboard</h1>
        </header>
        <EmptyState>Once you've logged tasks and gaps for a day or two, trends show up here.</EmptyState>
      </div>
    );
  }

  const chartData = history.map((h) => ({
    day: dayLabel(h.date),
    pressure: h.topPressure,
    used: h.gapHoursUsed,
    total: h.gapHoursTotal,
    utilization: h.gapHoursTotal > 0 ? Math.round((h.gapHoursUsed / h.gapHoursTotal) * 100) : 0,
  }));

  // streak: consecutive most-recent days with utilization >= 50%
  let streak = 0;
  for (let i = chartData.length - 1; i >= 0; i--) {
    if (chartData[i].utilization >= 50) streak++;
    else break;
  }

  const avgUtil = Math.round(chartData.reduce((s, d) => s + d.utilization, 0) / chartData.length);

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-ink">Dashboard</h1>
        <p className="mt-1 text-sm text-ink-muted">How pressure and gap usage have moved this week.</p>
      </header>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-energy-normal/30 bg-energy-normal/5 px-4 py-3 text-xs text-ink-muted">
        <span className="mt-0.5 text-energy-normal">●</span>
        <span><strong className="text-ink">Capacity, not guilt.</strong> GapPlan tracks whether your available time is actually covering the work that matters.</span>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Gap streak" value={`${streak}d`} sub="≥50% utilization" accent="text-pressure-low" />
        <Stat label="Avg utilization" value={`${avgUtil}%`} sub="of logged gap time" accent="text-energy-normal" />
        <Stat label="Today's pressure" value={`${chartData[chartData.length - 1].pressure}`} sub="top task, /100" accent="text-pressure-mid" />
      </div>

      <div className="mb-6 rounded-xl border border-panel-line bg-panel-surface p-5">
        <div className="mb-3 text-sm font-medium text-ink">Weekly pressure trend</div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={chartData} margin={{ left: -20, right: 10, top: 5 }}>
            <defs>
              <linearGradient id="pressureFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E9543F" stopOpacity={0.5} />
                <stop offset="100%" stopColor="#E9543F" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgb(var(--chart-grid))" vertical={false} />
            <XAxis dataKey="day" stroke="rgb(var(--chart-text))" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="rgb(var(--chart-text))" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{ background: "rgb(var(--chart-surface))", border: "1px solid rgb(var(--chart-grid))", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "rgb(var(--ink-muted))" }}
            />
            <Area type="monotone" dataKey="pressure" stroke="#E9543F" strokeWidth={2} fill="url(#pressureFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-xl border border-panel-line bg-panel-surface p-5">
        <div className="mb-3 text-sm font-medium text-ink">Gap utilization (hours used vs. available)</div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ left: -20, right: 10, top: 5 }}>
            <CartesianGrid stroke="rgb(var(--chart-grid))" vertical={false} />
            <XAxis dataKey="day" stroke="rgb(var(--chart-text))" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="rgb(var(--chart-text))" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: "rgb(var(--chart-surface))", border: "1px solid rgb(var(--chart-grid))", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "rgb(var(--ink-muted))" }}
            />
            <Bar dataKey="total" fill="rgb(var(--chart-grid))" radius={[4, 4, 0, 0]} name="Total gap hours" />
            <Bar dataKey="used" fill="#2F8FCA" radius={[4, 4, 0, 0]} name="Used on tasks" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, accent }) {
  return (
    <div className="rounded-xl border border-panel-line bg-panel-surface p-4">
      <div className="text-[10px] uppercase tracking-wider text-ink-faint">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold ${accent}`}>{value}</div>
      <div className="text-xs text-ink-faint">{sub}</div>
    </div>
  );
}
