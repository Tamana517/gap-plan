import { useState } from "react";
import { useApp } from "../state/AppState";
import PressureGauge from "../components/PressureGauge";
import EmptyState from "../components/EmptyState";
import { breakdownTask } from "../lib/ai";
import { formatHours } from "../lib/scheduler";

const BAND_RING = { high: "ring-pressure-high/40", mid: "ring-pressure-mid/40", low: "ring-pressure-low/40" };
function defaultDeadline() { const d=new Date(Date.now()+24*3600000); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,16); }

export default function TasksPage() {
  const { tasks, scoredTasks, gaps, addTask, removeTask, recordTaskProgress, markTaskComplete, addRemainingTime, loadDemoData } = useApp();
  const [form,setForm]=useState({name:"",type:"build",deadline:defaultDeadline(),effortHours:"1"});
  const [breakdowns,setBreakdowns]=useState({});
  const [progress,setProgress]=useState({});
  const [showRiskInfo,setShowRiskInfo]=useState(false);
  const submit=e=>{e.preventDefault(); if(!form.name.trim()||!form.deadline||!form.effortHours)return; addTask({...form,name:form.name.trim()}); setForm({name:"",type:"build",deadline:defaultDeadline(),effortHours:"1"});};
  const runBreakdown=async task=>{setBreakdowns(b=>({...b,[task.id]:{loading:true}})); const result=await breakdownTask(task,gaps); setBreakdowns(b=>({...b,[task.id]:{loading:false,...result}}));};
  const log=task=>{const h=Number(progress[task.id]||0); if(h>0) recordTaskProgress(task.id,h); setProgress(p=>({...p,[task.id]:""}));};
  const completed=tasks.filter(t=>t.completed);

  return <div className="mx-auto max-w-3xl">
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="max-w-2xl">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-energy-normal/25 bg-energy-normal/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-energy-normal">
          Smart study planning
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Turn your free time into your next best action.</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">GapPlan matches your available gaps with the work that needs attention most — so you know what to do next, not just what is due.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-energy-normal/25 bg-energy-normal/5 px-2.5 py-1 font-medium text-ink-muted"><span className="font-semibold text-ink">Smart risk</span> · time left + remaining work + available capacity</span>
          <button type="button" onClick={()=>setShowRiskInfo(true)} className="rounded-full border border-panel-line px-2.5 py-1 font-medium text-ink-muted transition-colors hover:bg-panel-raised hover:text-ink" aria-label="Learn how GapPlan calculates risk">ⓘ How does risk work?</button>
        </div>
      </div>
      {tasks.length===0 && <button onClick={loadDemoData} className="rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-panel-bg">⚡ Load demo</button>}
    </header>

    {showRiskInfo && <div className="mb-5 rounded-xl border border-energy-normal/30 bg-energy-normal/5 p-4 text-sm text-ink-muted" role="dialog" aria-label="How GapPlan calculates risk">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="font-display font-semibold text-ink">How GapPlan calculates risk</div>
          <p className="mt-1 text-xs leading-5">Risk is not just about the deadline date. GapPlan compares the work still needed with the real free time available before that deadline.</p>
          <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-lg bg-panel-bg p-2.5"><span className="font-semibold text-ink">⏱ Time left</span><span className="ml-1">actual hours/minutes until the deadline</span></div>
            <div className="rounded-lg bg-panel-bg p-2.5"><span className="font-semibold text-ink">📚 Work remaining</span><span className="ml-1">unfinished effort after logged progress</span></div>
            <div className="rounded-lg bg-panel-bg p-2.5"><span className="font-semibold text-ink">🕐 Free capacity</span><span className="ml-1">usable gaps before the deadline</span></div>
            <div className="rounded-lg bg-panel-bg p-2.5"><span className="font-semibold text-ink">📈 Actual progress</span><span className="ml-1">overruns increase remaining work instead of hiding it</span></div>
          </div>
          <p className="mt-3 text-xs font-medium text-ink">Same deadline ≠ same risk: a 5-hour task can be riskier than a 2-hour task due at the exact same time.</p>
        </div>
        <button type="button" onClick={()=>setShowRiskInfo(false)} className="rounded-full px-2 py-1 text-ink-faint hover:bg-panel-raised hover:text-ink" aria-label="Close risk explanation">✕</button>
      </div>
    </div>}

    <form onSubmit={submit} className="mb-8 grid grid-cols-1 gap-3 rounded-xl border border-panel-line bg-panel-surface p-5 sm:grid-cols-2">
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="text-xs text-ink-faint">Task name</span><input maxLength={200} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. DBMS Assignment" aria-label="Task name" className="rounded-lg border border-panel-line bg-panel-bg px-3 py-2 text-sm text-ink outline-none focus:border-energy-normal" /></label>
      <label className="flex flex-col gap-1"><span className="text-xs text-ink-faint">Type</span><select value={form.type} onChange={e=>setForm({...form,type:e.target.value})} className="rounded-lg border border-panel-line bg-panel-bg px-3 py-2 text-sm text-ink"><option value="build">Build / solve</option><option value="review">Review / read</option></select></label>
      <label className="flex flex-col gap-1"><span className="text-xs text-ink-faint">Estimated effort (hours)</span><input type="number" min="0.25" max="100" step="0.25" value={form.effortHours} onChange={e=>setForm({...form,effortHours:e.target.value})} aria-label="Estimated effort in hours" className="rounded-lg border border-panel-line bg-panel-bg px-3 py-2 text-sm text-ink" /></label>
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="text-xs text-ink-faint">Deadline</span><input type="datetime-local" value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})} aria-label="Task deadline" className="rounded-lg border border-panel-line bg-panel-bg px-3 py-2 text-sm text-ink" /></label>
      <button type="submit" className="sm:col-span-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-panel-bg">Add task</button>
    </form>

    {tasks.length===0 ? <EmptyState>No tasks yet — add one above or <button onClick={loadDemoData} className="font-semibold text-ink underline">load demo data</button> to see GapPlan in action.</EmptyState> : <div className="space-y-3">
      {scoredTasks.map((t,i)=>{
        const dl=new Date(t.deadline); const dlLabel=dl.toLocaleString(undefined,{weekday:"short",hour:"numeric",minute:"2-digit"}); const bd=breakdowns[t.id]; const remaining=Math.max(Number(t.remainingHours)||0,0); const spent=Number(t.spentHours)||0;
        return <div key={t.id} className={`animate-rise rounded-xl border border-panel-line bg-panel-surface p-4 ring-1 ring-inset ${BAND_RING[t._band]}`} style={{animationDelay:`${i*40}ms`}}>
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-[12rem] flex-1"><div className="flex items-center gap-2"><div className="font-display font-medium text-ink">{t.name}</div>{t.completed&&<span className="rounded-full bg-pressure-low/15 px-2 py-0.5 text-[10px] font-semibold text-pressure-low">COMPLETED</span>}</div>
              <div className="text-xs text-ink-muted">Due {dlLabel} · {t.effortHours}h estimate · {t.type==="build"?"Build/solve":"Review/read"}</div>
              <div className="mt-1 text-xs text-ink-faint">{formatHours(spent)} logged · {formatHours(remaining)} remaining {t.needsReestimate && <span className="font-medium text-pressure-mid">· estimate needs updating</span>}</div></div>
            {!t.completed&&<PressureGauge score={t._pressure} band={t._band} delay={i*40} />}
            {!t.completed&&<button aria-label={`Break down ${t.name} with AI`} onClick={()=>runBreakdown(t)} className="rounded-full border border-panel-line px-3 py-1.5 text-xs text-ink-muted hover:text-ink">{bd?.loading?"Thinking…":"✨ Break down"}</button>}
            <button aria-label={`Remove ${t.name}`} onClick={()=>removeTask(t.id)} className="rounded-full px-2 py-1 text-ink-faint hover:text-pressure-high" title="Remove task">✕</button>
          </div>

          {!t.completed&&<div className="mt-4 rounded-lg border border-panel-line bg-panel-bg p-3">
            <div className="mb-2 text-xs font-medium text-ink">Actual progress</div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="number" min="0.25" max="24" step="0.25" value={progress[t.id]||""} onChange={e=>setProgress({...progress,[t.id]:e.target.value})} placeholder="0.25" aria-label={`Hours actually spent on ${t.name}`} className="w-28 rounded-lg border border-panel-line bg-panel-surface px-3 py-2 text-sm text-ink" />
              <button onClick={()=>log(t)} className="rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-panel-bg">Log actual time</button>
              <button onClick={()=>markTaskComplete(t.id)} className="rounded-lg border border-pressure-low/40 bg-pressure-low/10 px-3 py-2 text-xs font-semibold text-pressure-low">Mark completed</button>
              <button onClick={()=>addRemainingTime(t.id,0.5)} className="rounded-lg border border-panel-line px-3 py-2 text-xs text-ink-muted hover:text-ink">+30 min still needed</button>
            </div>
            <p className="mt-2 text-[11px] text-ink-faint">If your original estimate was too small, log the real time and add more remaining work. Risk will recalculate immediately.</p>
          </div>}

          {bd&&!bd.loading&&<div className="mt-3 rounded-lg border border-panel-line bg-panel-bg p-3"><div className="mb-2 text-[10px] uppercase tracking-wider text-ink-faint">{bd.source==="ai"?"AI-generated sub-tasks":"Local fallback sub-tasks"}</div><ul className="space-y-1 text-sm text-ink">{bd.subtasks.map((s,idx)=><li key={idx} className="flex justify-between gap-3"><span>{s.label}</span><span className="shrink-0 font-mono text-ink-muted">{s.display}</span></li>)}</ul></div>}

          {!t.completed&&<div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"><div className="rounded-lg bg-panel-bg p-2"><div className="text-ink-faint">Time left</div><strong className="text-ink">{t._hoursLeft!=null?formatHours(t._hoursLeft):"—"}</strong></div><div className="rounded-lg bg-panel-bg p-2"><div className="text-ink-faint">Free capacity</div><strong className="text-ink">{formatHours(t._availableHours)}</strong></div><div className="rounded-lg bg-panel-bg p-2"><div className="text-ink-faint">Work / capacity</div><strong className="text-ink">{t._capacityRatio.toFixed(1)}×</strong></div><div className="rounded-lg bg-panel-bg p-2"><div className="text-ink-faint">Risk</div><strong className={t._band==="high"?"text-pressure-high":t._band==="mid"?"text-pressure-mid":"text-pressure-low"}>{t._pressure}/100</strong></div></div>}
        </div>;
      })}
      {completed.length>0&&<div className="rounded-xl border border-pressure-low/30 bg-pressure-low/5 p-4 text-sm text-ink-muted"><strong className="text-pressure-low">{completed.length} completed task{completed.length===1?"":"s"}.</strong> Completed work is removed from the next-action plan so your schedule can re-optimize.</div>}
    </div>}
  </div>;
}
