/**
 * GapPlan scheduler — explainable, time-aware and adaptive.
 *
 * Risk is based on REAL HOURS remaining, remaining work, and the amount of
 * usable gap capacity that exists before the deadline. A task that needs
 * 5 hours with the same deadline is therefore riskier than one needing 2.
 * If a student logs more time and the task is still unfinished, remainingHours
 * can be increased and the risk immediately reflects the new reality.
 */

const MIN_WORK_HOURS = 0.25;
const MAX_LOOKAHEAD_DAYS = 60;

function normalizedTask(task) {
  const estimate = Math.max(Number(task.effortHours) || 0, 0);
  const spent = Math.max(Number(task.spentHours) || 0, 0);
  const remaining = task.remainingHours == null
    ? Math.max(estimate - spent, 0)
    : Math.max(Number(task.remainingHours) || 0, 0);
  return { estimate, spent, remaining };
}

function dateWithTime(baseDate, hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map(Number);
  const d = new Date(baseDate);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

function dayKey(date) {
  return date.toLocaleDateString("en-US", { weekday: "short" }).toLowerCase();
}

function gapAppliesOnDate(gap, date) {
  if (!gap.day) return true;
  const wanted = String(gap.day).trim().slice(0, 3).toLowerCase();
  return wanted === dayKey(date).slice(0, 3);
}

/** Actual clock hours until the deadline. */
export function hoursUntil(deadline, now = new Date()) {
  return Math.max((new Date(deadline) - now) / 3600000, 0);
}

/**
 * Project recurring gap capacity into the real calendar until a deadline.
 * Gaps without a day are treated as today's reusable daily pattern; imported
 * gaps with a day are only counted on that weekday.
 */
export function availableGapHoursBeforeDeadline(gaps, deadline, now = new Date()) {
  const end = new Date(deadline);
  if (Number.isNaN(end.getTime()) || end <= now) return 0;

  let total = 0;
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);
  const last = new Date(end);
  last.setHours(0, 0, 0, 0);

  for (let d = 0; d <= MAX_LOOKAHEAD_DAYS && cursor <= last; d++) {
    for (const gap of gaps) {
      if (!gapAppliesOnDate(gap, cursor)) continue;
      const start = dateWithTime(cursor, gap.start);
      const finish = dateWithTime(cursor, gap.end);
      if (finish <= start) finish.setDate(finish.getDate() + 1);

      const clippedStart = new Date(Math.max(start.getTime(), now.getTime()));
      const clippedEnd = new Date(Math.min(finish.getTime(), end.getTime()));
      if (clippedEnd > clippedStart) total += (clippedEnd - clippedStart) / 3600000;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return +total.toFixed(2);
}

// ---- RISK SCORE ----
export function pressureScore(task, gaps, now = new Date()) {
  const { estimate, spent, remaining } = normalizedTask(task);
  if (task.completed || remaining <= 0) return 0;

  const deadline = new Date(task.deadline);
  if (Number.isNaN(deadline.getTime())) return 100;

  const timeLeft = hoursUntil(deadline, now);
  if (timeLeft <= 0) return 100;

  const available = availableGapHoursBeforeDeadline(gaps, deadline, now);
  const capacity = Math.max(available, MIN_WORK_HOURS);
  const workloadRatio = remaining / capacity;

  // 0 when a week+ remains, 100 near/at the deadline.
  const urgency = 100 * (1 - Math.min(timeLeft / (7 * 24), 1));
  // How much of the remaining work cannot currently fit before the deadline.
  const shortage = 100 * Math.min(Math.max(remaining - available, 0) / Math.max(remaining, MIN_WORK_HOURS), 1);
  // A task whose real time spent is already above its original estimate gets a
  // small adaptive penalty until the student marks it complete.
  const overrunRatio = estimate > 0 ? Math.max(spent - estimate, 0) / estimate : 0;
  const overrunPenalty = Math.min(overrunRatio * 20, 20);

  // Workload is deliberately the strongest signal: same deadline + more work
  // means higher risk. Urgency and impossible-capacity shortage add context.
  const workloadScore = Math.min(workloadRatio * 55, 55);
  const raw = workloadScore + urgency * 0.20 + shortage * 0.25 + overrunPenalty;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function bandFor(score) {
  if (score >= 70) return "high";
  if (score >= 35) return "mid";
  return "low";
}

export function totalGapHours(gaps) {
  return gaps.reduce((sum, g) => sum + gapDurationHours(g), 0);
}

export function gapDurationHours(gap) {
  const start = timeStringToDate(gap.start);
  let end = timeStringToDate(gap.end);
  if (end < start) end.setDate(end.getDate() + 1);
  return (end - start) / 3600000;
}

export function timeStringToDate(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

// ---- GAP <-> TASK MATCHING ----
const ENERGY_SWAP_MARGIN = 25;

export function buildPlan(tasks, gaps) {
  const remaining = tasks
    .map((t) => ({
      ...t,
      remainingHours: t.remainingHours == null
        ? Math.max(Number(t.effortHours) - Number(t.spentHours || 0), 0)
        : Math.max(Number(t.remainingHours), 0),
    }))
    .filter((t) => !t.completed && t.remainingHours > 0);

  const sortedGaps = [...gaps].sort((a, b) => timeStringToDate(a.start) - timeStringToDate(b.start));
  const plan = [];

  for (const gap of sortedGaps) {
    const gapHours = gapDurationHours(gap);
    if (gapHours <= 0) continue;

    const candidate = pickBestTask(remaining, gap.energy);
    if (!candidate) {
      plan.push({ gap, task: null, allocatedHours: gapHours, reason: "free" });
      continue;
    }

    const allocated = Math.min(gapHours, candidate.remainingHours);
    candidate.remainingHours = +(candidate.remainingHours - allocated).toFixed(2);
    plan.push({ gap, task: candidate, allocatedHours: allocated, leftoverInGap: +(gapHours - allocated).toFixed(2) });
  }
  return plan;
}

function pickBestTask(remaining, gapEnergy) {
  const unfinished = remaining.filter((t) => t.remainingHours > 0).sort((a, b) => b._pressure - a._pressure);
  if (!unfinished.length) return null;
  const top = unfinished[0];
  if (gapEnergy === "low" && top.type === "build") {
    const betterFit = unfinished.find((t) => t.type === "review" && top._pressure - t._pressure <= ENERGY_SWAP_MARGIN);
    if (betterFit) return betterFit;
  }
  return top;
}

export function formatHours(h) {
  const mins = Math.round(h * 60);
  if (mins < 60) return `${mins} min`;
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  return mm ? `${hh} hr ${mm} min` : `${hh} hr`;
}

export function scoreAll(tasks, gaps, now = new Date()) {
  return tasks
    .map((t) => {
      const normalized = normalizedTask(t);
      const score = pressureScore(t, gaps, now);
      const deadline = new Date(t.deadline);
      return {
        ...t,
        remainingHours: normalized.remaining,
        _pressure: score,
        _band: bandFor(score),
        _hoursLeft: Number.isNaN(deadline.getTime()) ? null : +hoursUntil(deadline, now).toFixed(1),
        _availableHours: Number.isNaN(deadline.getTime()) ? 0 : availableGapHoursBeforeDeadline(gaps, deadline, now),
        _capacityRatio: normalized.remaining > 0
          ? +(normalized.remaining / Math.max(Number.isNaN(deadline.getTime()) ? 0 : availableGapHoursBeforeDeadline(gaps, deadline, now), MIN_WORK_HOURS)).toFixed(2)
          : 0,
      };
    })
    .sort((a, b) => b._pressure - a._pressure);
}
