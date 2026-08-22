import { useApp } from "../state/AppState";
import EmptyState from "../components/EmptyState";
import { formatHours } from "../lib/scheduler";
const BAND_STYLE={high:"border-pressure-high/50 bg-pressure-high/10",mid:"border-pressure-mid/50 bg-pressure-mid/10",low:"border-pressure-low/50 bg-pressure-low/10"};
const BAND_DOT={high:"🔴",mid:"🟡",low:"🟢"};
const ENERGY_EMOJI={low:"😴",normal:"🙂",high:"🔥"};
export default function NextActionPage(){
 const {tasks,gaps,plan,recordTaskProgress,markTaskComplete}=useApp();
 if(!tasks.some(t=>!t.completed)||!gaps.length)return <div className="mx-auto max-w-3xl"><header className="mb-6"><h1 className="font-display text-2xl font-semibold text-ink">Next Best Action</h1><p className="mt-1 text-sm text-ink-muted">Your free time matched to the work that is most at risk.</p></header><EmptyState>Add at least one unfinished task and one gap to generate your next actions — or load demo data.</EmptyState></div>;
 const sorted=[...plan].sort((a,b)=>a.gap.start.localeCompare(b.gap.start));
 return <div className="mx-auto max-w-3xl"><header className="mb-6"><h1 className="font-display text-2xl font-semibold text-ink">Next Best Action</h1><p className="mt-1 text-sm text-ink-muted">The scheduler uses real time left, remaining work and available capacity. Completing or logging work re-optimizes the plan.</p></header>
  <div className="mb-6 rounded-xl border border-energy-normal/30 bg-energy-normal/5 px-5 py-4 text-sm text-ink-muted"><strong className="text-ink">The rule:</strong> protect the task with the highest risk, but only assign work that can realistically fit the gap and its energy level.</div>
  <div className="space-y-3">{sorted.map((slot,i)=>{const task=slot.task;const band=task?task._band:"low";return <div key={slot.gap.id} className={`animate-rise rounded-xl border p-4 ${BAND_STYLE[band]}`} style={{animationDelay:`${i*60}ms`}}>
   <div className="font-mono text-xs text-ink-muted">⏰ {slot.gap.start} – {slot.gap.end} · {formatHours(slot.allocatedHours)}</div>
   {!task?<><div className="mt-1 font-display font-medium text-ink">Nothing urgent — free time 🎉</div><div className="mt-0.5 text-sm text-ink-muted">Use it to rest or get ahead.</div></>:<>
    <div className="mt-1 font-display font-medium text-ink">{BAND_DOT[band]} {task.name}</div>
    <div className="mt-0.5 text-sm text-ink-muted">Risk {task._pressure}/100 · {task._hoursLeft!=null?formatHours(task._hoursLeft):"deadline unknown"} left · {formatHours(task.remainingHours)} still needed</div>
    <div className="mt-2 rounded-lg bg-panel-bg/70 px-3 py-2 text-xs text-ink-muted"><span className="font-medium text-ink">Why now:</span> {task._capacityRatio>1?`the remaining work is ${task._capacityRatio.toFixed(1)}× the available capacity before the deadline.`:`this is the highest-risk work that fits this ${slot.gap.energy}-energy gap.`}</div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="rounded-full border border-panel-line px-2.5 py-1 text-xs text-ink-muted">{ENERGY_EMOJI[slot.gap.energy]} {slot.gap.energy} energy</span><div className="flex gap-2"><button aria-label={`Log ${formatHours(slot.allocatedHours)} for ${task.name}`} onClick={()=>recordTaskProgress(task.id,slot.allocatedHours)} className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-panel-bg">Log {formatHours(slot.allocatedHours)}</button><button onClick={()=>markTaskComplete(task.id)} className="rounded-full border border-pressure-low/40 bg-pressure-low/10 px-3 py-1.5 text-xs font-semibold text-pressure-low">I finished it</button></div></div>
   </>}
  </div>})}</div>
 </div>;
}
