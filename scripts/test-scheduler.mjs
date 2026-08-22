import { pressureScore, bandFor, buildPlan, scoreAll, formatHours, hoursUntil, availableGapHoursBeforeDeadline } from "../src/lib/scheduler.js";
let failed=false; function check(label,cond){console.log(`${cond?"PASS":"FAIL"} — ${label}`);if(!cond)failed=true;}
const fixedNow=new Date("2026-08-22T10:00:00");
const mk=h=>{const d=new Date(fixedNow);d.setTime(d.getTime()+h*3600000);return d.toISOString();};
const tasks=[
 {id:"t1",name:"DBMS Assignment",type:"build",deadline:mk(20),effortHours:"2"},
 {id:"t2",name:"AI Quiz",type:"review",deadline:mk(44),effortHours:"1"},
 {id:"t3",name:"Java Project",type:"build",deadline:mk(110),effortHours:"4"},
];
const gaps=[{id:"g1",start:"11:00",end:"11:25",energy:"normal"},{id:"g2",start:"12:25",end:"13:00",energy:"low"},{id:"g3",start:"16:00",end:"17:00",energy:"high"}];
const scored=scoreAll(tasks,gaps,fixedNow); console.log("  scores:",scored.map(t=>`${t.name}=${t._pressure}`).join(", "));
check("actual time left is measured in hours",hoursUntil(mk(5),fixedNow)===5);
check("deadline within 20h sees only usable gaps before it",availableGapHoursBeforeDeadline(gaps,mk(20),fixedNow)===2);
check("DBMS Assignment scores highest pressure",scored[0].name==="DBMS Assignment");
check("all tasks have valid bands",scored.every(t=>["low","mid","high"].includes(t._band)));
const sameDeadline=mk(30); const small={id:"s",name:"Small",deadline:sameDeadline,effortHours:"2"}; const large={id:"l",name:"Large",deadline:sameDeadline,effortHours:"5"};
check("same deadline + more effort means higher risk",pressureScore(large,gaps,fixedNow)>pressureScore(small,gaps,fixedNow));
const overrun={id:"o",name:"Overrun",deadline:mk(20),effortHours:"2",spentHours:"2",remainingHours:"1"};
check("unfinished overrun keeps remaining work visible",pressureScore(overrun,gaps,fixedNow)>0);
const completed={...overrun,completed:true,remainingHours:0}; check("completed task has zero risk",pressureScore(completed,gaps,fixedNow)===0);
const plan=buildPlan(scored,gaps); check("plan covers all 3 gaps",plan.length===3); check("DBMS can be fully covered by today's 2h gaps",plan.reduce((s,p)=>p.task?.id==="t1"?s+p.allocatedHours:s,0)>=2); check("chronological first gap is 11:00",plan[0].gap.start==="11:00");
check("formatHours(0.5) => 30 min",formatHours(0.5)==="30 min"); check("formatHours(1) => 1 hr",formatHours(1)==="1 hr"); check("formatHours(1.5) => 1 hr 30 min",formatHours(1.5)==="1 hr 30 min");
check("bandFor(80) = high",bandFor(80)==="high"); check("bandFor(50) = mid",bandFor(50)==="mid"); check("bandFor(10) = low",bandFor(10)==="low");
console.log(failed?"\nSCHEDULER TESTS: FAILED":"\nSCHEDULER TESTS: PASSED"); process.exit(failed?1:0);
