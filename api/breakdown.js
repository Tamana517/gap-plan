/**
 * /api/breakdown — Vercel serverless function.
 * Server-side only: the Anthropic key never reaches the browser.
 * The endpoint validates and bounds all user-controlled input and returns
 * generic errors so provider/internal details are not leaked to clients.
 */
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const requestLog = new Map();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const ip = String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || "unknown").split(",")[0].trim();
  const now = Date.now();
  const recent = (requestLog.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    res.setHeader("Retry-After", "60");
    res.status(429).json({ error: "Too many AI requests. Please wait a minute and try again." });
    return;
  }
  recent.push(now);
  requestLog.set(ip, recent);

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "AI breakdown is temporarily unavailable." });
    return;
  }

  try {
    const { task, gaps } = req.body || {};
    const name = typeof task?.name === "string" ? task.name.trim() : "";
    const effort = Number(task?.effortHours);
    const deadline = typeof task?.deadline === "string" ? task.deadline : "";
    const type = task?.type === "review" ? "review" : "build";

    if (!name || name.length > 200 || !Number.isFinite(effort) || effort < 0.25 || effort > 100 || !deadline || Number.isNaN(new Date(deadline).getTime())) {
      res.status(400).json({ error: "Invalid task data." });
      return;
    }

    const safeGaps = Array.isArray(gaps) ? gaps.slice(0, 100).map((g) => ({
      start: typeof g?.start === "string" ? g.start.slice(0, 5) : "",
      end: typeof g?.end === "string" ? g.end.slice(0, 5) : "",
      energy: ["low", "normal", "high"].includes(g?.energy) ? g.energy : "normal",
    })) : [];

    const gapSummary = safeGaps.map((g) => `${g.start}-${g.end} (${g.energy} energy)`).join(", ") || "no gaps logged yet";
    const prompt = `Break the following task into sub-tasks sized to fit real free-time gaps in a student's day.

Task: "${name}" (${type === "review" ? "review/read" : "build/solve"} work, ${effort} hours total, due ${deadline})
Today's free gaps: ${gapSummary}

Return ONLY a JSON array (no markdown fences, no prose) of 2-5 sub-tasks, each shaped exactly like:
{"label": "short imperative sub-task name", "effortHours": number}

The effortHours values must sum to approximately ${effort}. Prefer sizes close to the gap durations listed above so each sub-task is actually completable in one sitting.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 500, messages: [{ role: "user", content: prompt }] }),
    });

    if (!response.ok) {
      console.error("Anthropic request failed:", response.status);
      res.status(502).json({ error: "AI breakdown is temporarily unavailable." });
      return;
    }

    const data = await response.json();
    const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
    const cleaned = text.replace(/^```json\s*|```$/g, "").trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) throw new Error("Invalid AI shape");

    const normalized = parsed.slice(0, 5).filter((s) => {
      const label = typeof s?.label === "string" ? s.label.trim() : "";
      const h = Number(s?.effortHours);
      return label && label.length <= 160 && Number.isFinite(h) && h > 0 && h <= 24;
    }).map((s) => ({ label: s.label.trim(), effortHours: +Number(s.effortHours).toFixed(2), display: formatHours(Number(s.effortHours)) }));

    if (!normalized.length) throw new Error("No valid subtasks returned");
    res.status(200).json({ subtasks: normalized });
  } catch (err) {
    console.error("AI breakdown error:", err?.message || err);
    res.status(500).json({ error: "AI breakdown is temporarily unavailable." });
  }
}

function formatHours(h) { const mins=Math.round(h*60); if(mins<60)return `${mins} min`; const hh=Math.floor(mins/60),mm=mins%60; return mm?`${hh} hr ${mm} min`:`${hh} hr`; }
