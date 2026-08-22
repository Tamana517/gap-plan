import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Store } from "../lib/store";
import { scoreAll, buildPlan, totalGapHours, gapDurationHours, bandFor } from "../lib/scheduler";
import { useToast } from "./ToastContext";

const AppCtx = createContext(null);

function todayKey(d = new Date()) { return d.toISOString().slice(0, 10); }

function normalizeTask(task) {
  const estimate = Math.max(Number(task.effortHours) || 0.25, 0.25);
  const spent = Math.max(Number(task.spentHours) || 0, 0);
  const remaining = task.remainingHours == null ? Math.max(estimate - spent, 0) : Math.max(Number(task.remainingHours) || 0, 0);
  return { ...task, effortHours: String(estimate), spentHours: +spent.toFixed(2), remainingHours: +remaining.toFixed(2), completed: Boolean(task.completed) };
}

function seedHistory() {
  const samples = [[58,1.4,2.8],[51,1.8,2.9],[67,1.6,3.2],[44,2.2,3.0],[39,2.5,3.1],[31,2.8,3.3]];
  const out = [], now = new Date();
  for (let i = 6; i >= 1; i--) { const d = new Date(now); d.setDate(d.getDate()-i); const s=samples[6-i]; out.push({date:todayKey(d),topPressure:s[0],gapHoursUsed:s[1],gapHoursTotal:s[2]}); }
  return out;
}

export function AppProvider({ children }) {
  const [tasks, setTasks] = useState(() => Store.getTasks().map(normalizeTask));
  const [gaps, setGaps] = useState(() => Store.getGaps());
  const [history, setHistory] = useState(() => { const e=Store.getHistory(); if(e.length) return e; const s=seedHistory(); Store.saveHistory(s); return s; });
  const [theme, setTheme] = useState(() => Store.getTheme());
  const toast = useToast();

  useEffect(() => Store.saveTasks(tasks), [tasks]);
  useEffect(() => Store.saveGaps(gaps), [gaps]);
  useEffect(() => Store.saveHistory(history), [history]);
  useEffect(() => {
    Store.saveTheme(theme);
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#F7F9FC" : "#0A0D13");
  }, [theme]);

  useEffect(() => {
    if (!tasks.length && !gaps.length) return;
    const key=todayKey();
    const scores=scoreAll(tasks,gaps);
    const top=scores.length ? Math.max(...scores.map(t=>t._pressure)) : 0;
    const plan=buildPlan(scores,gaps);
    const used=plan.reduce((s,p)=>p.task?s+p.allocatedHours:s,0);
    const total=totalGapHours(gaps);
    setHistory(h=>[...h.filter(r=>r.date!==key),{date:key,topPressure:top,gapHoursUsed:+used.toFixed(2),gapHoursTotal:+total.toFixed(2)}].sort((a,b)=>a.date.localeCompare(b.date)));
  }, [tasks,gaps]);

  const addTask = (task) => { const t=normalizeTask({id:Store.uid(),...task}); setTasks(x=>[...x,t]); toast?.show(`Added "${t.name}"`); };
  const removeTask = (id) => setTasks(t=>t.filter(x=>x.id!==id));
  const updateTask = (id, patch) => setTasks(ts=>ts.map(t=>t.id===id?normalizeTask({...t,...patch}):t));

  const recordTaskProgress = (id, hours) => {
    const amount=Math.max(Number(hours)||0,0);
    if (!amount) return;
    setTasks(ts=>ts.map(t=>{
      if(t.id!==id || t.completed) return t;
      const spent=+(Number(t.spentHours||0)+amount).toFixed(2);
      const oldRemaining=t.remainingHours==null?Math.max(Number(t.effortHours)-Number(t.spentHours||0),0):Number(t.remainingHours);
      const rawRemaining = oldRemaining - amount;
      const needsReestimate = rawRemaining <= 0;
      const remaining = +Math.max(rawRemaining, needsReestimate ? 0.25 : 0).toFixed(2);
      return {...t,spentHours:spent,remainingHours:remaining,needsReestimate:t.needsReestimate || needsReestimate};
    }));
    toast?.show(`Logged ${amount < 1 ? Math.round(amount*60)+" min" : amount+" hr"}`);
  };

  const markTaskComplete = (id) => { setTasks(ts=>ts.map(t=>t.id===id?{...t,completed:true,remainingHours:0}:t)); toast?.show("Task completed ✓"); };
  const addRemainingTime = (id, hours) => { const extra=Math.max(Number(hours)||0,0); if(!extra)return; setTasks(ts=>ts.map(t=>t.id===id?{...t,remainingHours:+(Number(t.remainingHours||0)+extra).toFixed(2),completed:false}:t)); toast?.show(`Added ${extra < 1 ? Math.round(extra*60)+" min" : extra+" hr"} of remaining work`); };

  const overlaps = (a,b) => {
    if (a.day && b.day && String(a.day).slice(0,3).toLowerCase() !== String(b.day).slice(0,3).toLowerCase()) return false;
    const toMin = v => { const [h,m]=String(v).split(":").map(Number); return h*60+m; };
    return toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);
  };
  const addGap = (gap) => {
    if (gapDurationHours(gap) < 0.25) { toast?.show("Gap must be at least 15 minutes"); return; }
    if (gaps.some(existing => overlaps(existing, gap))) { toast?.show("That gap overlaps an existing gap"); return; }
    setGaps(g=>[...g,{id:Store.uid(),...gap}]);
  };
  const addGaps = (newGaps, opts={}) => {
    const accepted=[]; const working=[...gaps];
    for (const x of newGaps) {
      if (gapDurationHours(x) < 0.25 || working.some(existing=>overlaps(existing,x))) continue;
      const item={id:Store.uid(),...x}; accepted.push(item); working.push(item);
    }
    if (accepted.length) setGaps(g=>[...g,...accepted]);
    if(opts.silent!==true) toast?.show(`${accepted.length} gap${accepted.length===1?"":"s"} added${accepted.length<newGaps.length?"; overlaps/short gaps skipped":""}`);
  };
  const removeGap = (id) => setGaps(g=>g.filter(x=>x.id!==id));
  const replaceGaps = (newGaps) => setGaps(newGaps.map(x=>({id:Store.uid(),...x})));

  const loadDemoData = () => {
    const now=new Date(); const mk=h=>{const d=new Date(now);d.setHours(now.getHours()+h,now.getMinutes(),0,0);return d.toISOString().slice(0,16);};
    setTasks([
      normalizeTask({id:Store.uid(),name:"DBMS Assignment",type:"build",deadline:mk(8),effortHours:"2"}),
      normalizeTask({id:Store.uid(),name:"AI Quiz",type:"review",deadline:mk(20),effortHours:"1"}),
      normalizeTask({id:Store.uid(),name:"Java Project",type:"build",deadline:mk(44),effortHours:"4"}),
    ]);
    setGaps([{id:Store.uid(),start:"11:00",end:"11:25",energy:"normal"},{id:Store.uid(),start:"12:25",end:"13:00",energy:"low"},{id:Store.uid(),start:"16:00",end:"17:00",energy:"high"}]);
    toast?.show("Demo data loaded ✨");
  };
  const clearAll = () => { setTasks([]);setGaps([]);toast?.show("Cleared"); };

  const scoredTasks=useMemo(()=>scoreAll(tasks,gaps),[tasks,gaps]);
  const plan=useMemo(()=>buildPlan(scoredTasks,gaps),[scoredTasks,gaps]);
  const globalPressure=useMemo(()=>{if(!scoredTasks.length)return null;const top=Math.max(...scoredTasks.map(t=>t._pressure));return{score:top,band:bandFor(top)};},[scoredTasks]);

  return <AppCtx.Provider value={{tasks,gaps,history,theme,setTheme,scoredTasks,plan,globalPressure,addTask,removeTask,updateTask,recordTaskProgress,markTaskComplete,addRemainingTime,addGap,addGaps,removeGap,replaceGaps,loadDemoData,clearAll}}>{children}</AppCtx.Provider>;
}
export function useApp(){return useContext(AppCtx);}
