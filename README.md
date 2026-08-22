# GapPlan — Turn invisible time into academic progress

GapPlan is a **pressure-aware student micro-scheduler**. Instead of asking
"what should I do today?", it answers:

> **"Given the free time I actually have, what should I do next — and why?"**

It combines deadline urgency, workload, realistic capacity, and energy level.
The result is an explainable plan that turns 20–60 minute gaps between classes
into useful progress without pretending every free minute has the same value.

## Why this can win a hackathon

Most student planners schedule tasks against a clock. GapPlan schedules them
against **capacity**.

Its differentiators are:

- **Adaptive Risk Score:** uses actual hours left, remaining work, and real free capacity before the deadline. Two tasks with the same deadline can have very different risk when one needs more work.
- **Energy matching:** low-energy gaps can prefer review work; high-energy gaps
  can take deeper build/solve work.
- **Micro-tasking:** AI breaks large work into chunks that fit real gaps.
- **Explainable recommendations:** every next action says why it was chosen.
- **No-AI failure mode:** the local deterministic breakdown keeps the demo
  functional even when the model/API is unavailable.
- **Timetable-to-gaps import:** upload a CSV instead of manually entering every
  free period.
- **Weekly timetable safety:** when a CSV contains multiple days, GapPlan lets
  the student explicitly choose the day instead of mixing Monday's capacity
  with Tuesday's.
- **Adaptive progress:** log actual time spent. If the original estimate was too small, GapPlan keeps unfinished work visible and lets the student add remaining time; risk recalculates immediately.
- **Persistent local data:** tasks, gaps, progress, theme, and history survive refreshes through localStorage.
- **Responsive UI:** desktop sidebar plus a mobile bottom navigation.
- **Production polish:** route code-splitting, favicon, web manifest, reduced
  motion support, keyboard/focus-friendly controls, and defensive validation.

## The 60-second judge demo

1. Open the app and click **⚡ Load demo data**.
2. Show **My Tasks**:
   - DBMS Assignment becomes the highest-pressure item.
   - Point out that pressure is not just "closest deadline"; it considers
     workload versus usable capacity.
3. Click **✨ Break down with AI** on DBMS Assignment.
   - Explain that the task is converted into gap-sized actions.
   - If there is no API key, the local fallback still demonstrates the feature.
4. Open **My Gaps**.
   - Drag across the timeline to create a new 25–60 minute gap.
   - Change the energy selector and explain why energy matters.
5. Open **Next Best Action**.
   - This is the money shot: GapPlan assigns the newly available time to the
     highest-value work and explains **why now**.
   - Log the actual time for one action; show that the remaining work and risk re-optimize.
   - If the estimate was too optimistic, add remaining time and show the risk increase.
6. Open **Import Timetable**.
   - Upload the included CSV template or a real timetable.
   - If the CSV contains Mon/Tue/etc., choose the day and show that capacity
     is kept separate.
7. Open **Dashboard**.
   - Show pressure trending down and gap utilization trending up.

### The one-line pitch

**"GapPlan doesn't create more time for students — it makes the time they
already have usable."**

## Technical architecture

- Vite + React 19
- React Router with lazy-loaded routes
- Tailwind CSS
- Recharts
- localStorage persistence
- Vercel serverless function for optional Claude-powered task breakdown
- deterministic local AI fallback

### Core logic

`src/lib/scheduler.js` contains the explainable scheduling brain:

- `pressureScore(task, gaps, now)`
- `bandFor(score)`
- `buildPlan(tasks, gaps)`
- `scoreAll(tasks, gaps, now)`

Risk is calculated from real hours until the deadline, remaining work, projected gap capacity before that deadline, and a small overrun signal. The allocator walks gaps chronologically and prioritizes unfinished work by risk, with an energy-aware tiebreaker.

## AI

The frontend calls `/api/breakdown`. The Vercel function calls Anthropic when
`ANTHROPIC_API_KEY` is configured. If the API is unavailable, the frontend
automatically falls back to a deterministic gap-sized breakdown.

This means **AI is an enhancement, not a single point of failure** during a
hackathon demo.

## Timetable CSV

Expected columns:

```csv
day,start,end,course
Mon,09:00,10:30,DBMS Lecture
Mon,10:45,12:00,AI Lab
Mon,14:30,16:00,Java Project Lab
```

`day` is optional for a single representative day. For a weekly timetable,
GapPlan detects the distinct days and provides a day selector so capacity is
never accidentally mixed across days.

## Testing

The core tests can run without installing browser dependencies:

```bash
node scripts/test-scheduler.mjs
node scripts/test-csv.mjs
```

They cover the pitch scenario, pressure bands, energy matching, malformed CSVs,
overlapping classes, full days, and multi-day timetable isolation.

The repository also contains `scripts/smoke.mjs` for the full DOM smoke pass.
It requires the project's npm dependencies (including jsdom).

The current release also hardens the AI endpoint with bounded input, generic external errors, a lightweight per-instance rate limit, and response validation. The UI includes both dark and bright themes, keyboard-visible focus states, an accessible time-entry alternative to drag-only gap creation, and a mobile demo-data entry point.

## Run locally

```bash
npm install
npm run dev
```

## Deploy to Vercel

```bash
npm i -g vercel
vercel
```

Then add:

```text
ANTHROPIC_API_KEY=sk-ant-...
```

to the Vercel project's environment variables.

The application remains fully usable without the key.

## Structure

```text
gapplan-react/
├── api/breakdown.js
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   └── manifest.webmanifest
├── scripts/
│   ├── test-scheduler.mjs
│   ├── test-csv.mjs
│   └── smoke.mjs
├── src/
│   ├── components/
│   ├── lib/
│   ├── pages/
│   └── state/
├── index.html
└── vercel.json
```

## Hackathon pitch

**Turn your free time into your next best action.** GapPlan matches available study gaps with the work that needs attention most. Its risk model uses actual time left, remaining work, and usable capacity before a deadline — so two tasks with the same deadline can have different risk. Logged progress and overruns update the remaining work instead of assuming the original estimate was perfect.
