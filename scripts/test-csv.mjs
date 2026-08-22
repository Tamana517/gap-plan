import { parseTimetableCSV, CSV_TEMPLATE } from "../src/lib/csv.js";

let failed = false;
function check(label, cond) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}`);
  if (!cond) failed = true;
}

// 1. The bundled template should parse cleanly
{
  const { gaps, errors } = parseTimetableCSV(CSV_TEMPLATE);
  check("template: no errors", errors.length === 0);
  check("template: produces gaps", gaps.length > 0);
  check("template: first gap starts at day start (08:00)", gaps[0]?.start === "08:00");
  console.log("  gaps:", gaps.map((g) => `${g.start}-${g.end} (${g.energy})`).join(", "));
}

// 2. Overlapping / unsorted class rows should merge correctly
{
  const csv = `day,start,end,course
Mon,10:00,11:00,B
Mon,09:00,10:30,A
Mon,15:00,16:00,C`;
  const { gaps, busyBlocks, errors } = parseTimetableCSV(csv);
  check("overlap: no errors", errors.length === 0);
  check("overlap: merges 09:00-10:30 and 10:00-11:00 into one block", busyBlocks.length === 2);
  check("overlap: merged block spans 09:00-11:00", busyBlocks[0].start === 9 * 60 && busyBlocks[0].end === 11 * 60);
  check("overlap: gap before first class (08:00-09:00)", gaps.some((g) => g.start === "08:00" && g.end === "09:00"));
  check("overlap: gap between classes (11:00-15:00)", gaps.some((g) => g.start === "11:00" && g.end === "15:00"));
  check("overlap: gap after last class (16:00-22:00)", gaps.some((g) => g.start === "16:00" && g.end === "22:00"));
}

// 3. Malformed rows should be reported, not crash
{
  const csv = `day,start,end,course
Mon,notatime,10:00,Bad
Mon,09:00,08:00,Inverted
Mon,13:00,14:00,Good`;
  const { gaps, errors } = parseTimetableCSV(csv);
  check("malformed: reports 2 errors", errors.length === 2);
  check("malformed: still produces gaps around the one good row", gaps.length > 0);
}

// 4. Missing start/end columns should fail gracefully
{
  const csv = `day,course\nMon,X`;
  const { gaps, errors } = parseTimetableCSV(csv);
  check("missing columns: reports an error", errors.length === 1);
  check("missing columns: no gaps returned", gaps.length === 0);
}

// 5. Header-only file
{
  const { gaps, errors } = parseTimetableCSV("day,start,end,course");
  check("header-only: reports an error", errors.length === 1);
  check("header-only: no gaps", gaps.length === 0);
}

// 6. A day full of back-to-back classes should yield zero gaps
{
  const csv = `day,start,end,course
Mon,08:00,22:00,Marathon`;
  const { gaps, errors } = parseTimetableCSV(csv);
  check("full day: no errors", errors.length === 0);
  check("full day: zero gaps", gaps.length === 0);
}

// 7. Weekly timetable rows stay isolated by day
{
  const csv = `day,start,end,course
Mon,09:00,10:00,DBMS
Mon,14:00,15:00,AI
Tue,10:00,11:00,Java
Tue,16:00,17:00,Lab`;
  const auto = parseTimetableCSV(csv);
  const tue = parseTimetableCSV(csv, "Tue");
  check("weekly: detects both days", auto.days.length === 2);
  check("weekly: default view uses only one day", auto.gaps.every((g) => g.day === "Mon"));
  check("weekly: selecting Tue excludes Mon classes", tue.gaps.every((g) => g.day === "Tue") && tue.gaps.some((g) => g.start === "08:00" && g.end === "10:00"));
}

console.log(failed ? "\nCSV TESTS: FAILED" : "\nCSV TESTS: PASSED");
process.exit(failed ? 1 : 0);
