import { gapDurationHours, formatHours } from "./scheduler";

/**
 * Ask Claude (via the /api/breakdown serverless function) to split a task
 * into gap-sized sub-tasks. If the function isn't deployed, there's no key
 * configured, or the network call fails for any reason, we fall back to a
 * deterministic local heuristic so the demo never breaks in front of judges.
 */
export async function breakdownTask(task, gaps) {
  try {
    const res = await fetch("/api/breakdown", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, gaps }),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.subtasks) || data.subtasks.length === 0) {
      throw new Error("empty response");
    }
    return { subtasks: data.subtasks, source: "ai" };
  } catch {
    return { subtasks: localBreakdown(task, gaps), source: "local" };
  }
}

// Deterministic fallback: chunk the task's effort into pieces sized to the
// day's actual gaps (largest gaps first), so the plan is still literally
// achievable even without a live model call.
function localBreakdown(task, gaps) {
  const effort = Math.max(Number(task.remainingHours ?? task.effortHours), 0.25);
  const sortedGaps = [...gaps].sort((a, b) => gapDurationHours(b) - gapDurationHours(a));
  const chunkSizes = sortedGaps.length
    ? sortedGaps.map((g) => Math.min(gapDurationHours(g), 1.5)).filter((h) => h > 0.1)
    : [1];

  const pieces = [];
  let remaining = effort;
  let i = 0;
  while (remaining > 0.05 && pieces.length < 6) {
    const size = Math.min(chunkSizes[i % chunkSizes.length] || 0.5, remaining);
    pieces.push(size);
    remaining = +(remaining - size).toFixed(2);
    i++;
  }
  if (pieces.length === 0) pieces.push(effort);

  const verbs =
    task.type === "review"
      ? ["Skim the material", "Take notes on key points", "Self-test / recall", "Review flagged sections"]
      : ["Outline the approach", "Build the core piece", "Handle edge cases", "Test and clean up"];

  return pieces.map((hours, idx) => ({
    label: `${verbs[idx % verbs.length]} — ${task.name}`,
    effortHours: hours,
    display: formatHours(hours),
  }));
}
