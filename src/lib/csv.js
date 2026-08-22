/**
 * csv.js — turn an uploaded class timetable into gaps automatically.
 * Expected columns (header row required, order flexible): day, start, end, course
 * "day" is optional — if every row omits it, the whole file is treated as
 * one representative day. Times are HH:MM 24h.
 *
 * This is the complement to the drag-to-create timeline: instead of
 * marking free time by hand, GapPlan subtracts your class blocks from the
 * 8am–10pm window and hands back whatever's left over as gaps.
 */
const DAY_START_MIN = 8 * 60;
const DAY_END_MIN = 22 * 60;
const MIN_GAP_MINUTES = 15;

function toMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59) return null;
  return h * 60 + min;
}

function toHHMM(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function splitCsvLine(line) {
  // simple CSV split: good enough for a timetable export, handles quoted commas
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQuotes = !inQuotes;
    else if (c === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else cur += c;
  }
  out.push(cur.trim());
  return out;
}

// Energy heuristic for an auto-detected gap: right after a long stretch of
// classes (or after typical lunch hours) is a low-energy slot; a clear
// evening stretch with no adjacent class right before it is high-energy.
function guessEnergy(startMin) {
  const startH = startMin / 60;
  if (startH >= 12 && startH < 14.5) return "low";
  if (startH >= 17) return "high";
  return "normal";
}

export function parseTimetableCSV(text, selectedDay = null) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { gaps: [], busyBlocks: [], errors: ["File needs a header row plus at least one class row."] };
  }

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = {
    day: header.indexOf("day"),
    start: header.findIndex((h) => h.includes("start")),
    end: header.findIndex((h) => h.includes("end")),
    course: header.findIndex((h) => h.includes("course") || h.includes("class") || h.includes("subject")),
  };

  if (idx.start === -1 || idx.end === -1) {
    return {
      gaps: [],
      busyBlocks: [],
      errors: ["Couldn't find start/end columns. Expected a header like: day,start,end,course"],
    };
  }

  const errors = [];
  const busyBlocks = [];

  lines.slice(1).forEach((line, i) => {
    const cols = splitCsvLine(line);
    const startRaw = cols[idx.start];
    const endRaw = cols[idx.end];
    const start = toMinutes(startRaw || "");
    const end = toMinutes(endRaw || "");
    if (start == null || end == null || end <= start) {
      errors.push(`Row ${i + 2}: couldn't read a valid time range ("${startRaw}"–"${endRaw}"), skipped.`);
      return;
    }
    busyBlocks.push({
      day: idx.day !== -1 ? cols[idx.day] : "",
      start: Math.max(start, DAY_START_MIN),
      end: Math.min(end, DAY_END_MIN),
      course: idx.course !== -1 ? cols[idx.course] : "Class",
    });
  });

  const days = [...new Set(busyBlocks.map((b) => b.day).filter(Boolean))];
  const activeDay = selectedDay || days[0] || "";
  const dayBlocks = activeDay ? busyBlocks.filter((b) => b.day === activeDay) : busyBlocks;

  dayBlocks.sort((a, b) => a.start - b.start);

  // Merge overlapping/adjacent blocks, then take the complement for the
  // selected day. The UI asks the user to choose a day when the file is a
  // real weekly timetable, so we never accidentally mix Monday and Tuesday.
  const merged = [];
  for (const b of dayBlocks) {
    const last = merged[merged.length - 1];
    if (last && b.start <= last.end) last.end = Math.max(last.end, b.end);
    else merged.push({ ...b });
  }

  const gaps = [];
  let cursor = DAY_START_MIN;
  for (const b of merged) {
    if (b.start - cursor >= MIN_GAP_MINUTES) {
      gaps.push({
        start: toHHMM(cursor),
        end: toHHMM(b.start),
        energy: guessEnergy(cursor),
        day: activeDay,
      });
    }
    cursor = Math.max(cursor, b.end);
  }
  if (DAY_END_MIN - cursor >= MIN_GAP_MINUTES) {
    gaps.push({
      start: toHHMM(cursor),
      end: toHHMM(DAY_END_MIN),
      energy: guessEnergy(cursor),
      day: activeDay,
    });
  }

  if (days.length > 1 && !selectedDay) {
    errors.push(`Weekly timetable detected (${days.join(", ")}). Showing ${activeDay}; choose another day above.`);
  }

  return { gaps, busyBlocks: merged, days, selectedDay: activeDay, errors };

}

export const CSV_TEMPLATE = `day,start,end,course
Mon,09:00,10:30,DBMS Lecture
Mon,10:45,12:00,AI Lab
Mon,14:30,16:00,Java Project Lab
`;
