import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../state/AppState";
import { parseTimetableCSV, CSV_TEMPLATE } from "../lib/csv";
import { formatHours, gapDurationHours } from "../lib/scheduler";

export default function ImportPage() {
  const { addGaps, replaceGaps, gaps } = useApp();
  const [preview, setPreview] = useState(null); // { gaps, busyBlocks, errors, fileName, days, selectedDay, rawText }
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const handleFile = (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setPreview({ gaps: [], busyBlocks: [], errors: ["File is too large. Please upload a CSV smaller than 5 MB."], fileName: file.name, days: [], selectedDay: "", rawText: "" });
      return;
    }
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setPreview({ gaps: [], busyBlocks: [], errors: ["Please upload a CSV timetable file."], fileName: file.name, days: [], selectedDay: "", rawText: "" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawText = String(reader.result);
      const result = parseTimetableCSV(rawText);
      setPreview({ ...result, fileName: file.name, rawText });
    };
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gapplan-timetable-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const confirmImport = (mode) => {
    if (!preview) return;
    if (mode === "replace") replaceGaps(preview.gaps);
    else addGaps(preview.gaps);
    navigate("/gaps");
  };

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-ink">Import Timetable</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Upload your class schedule as a CSV and GapPlan detects your free gaps automatically — the complement to
          dragging them in by hand.
        </p>
      </header>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => inputRef.current?.click()}
        className={`mb-4 cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragOver ? "border-energy-normal bg-energy-normal/10" : "border-panel-line bg-panel-surface hover:border-ink-faint"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <div className="font-display text-ink">Drop your timetable CSV here, or click to browse</div>
        <div className="mt-1 text-xs text-ink-faint">Columns: day (optional), start, end, course</div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            downloadTemplate();
          }}
          className="mt-4 rounded-full border border-panel-line px-3 py-1.5 text-xs text-ink-muted hover:text-ink"
        >
          Download a template
        </button>
      </div>

      {preview && (
        <div className="animate-rise space-y-4">
          {preview.days?.length > 1 && (
            <div className="rounded-xl border border-panel-line bg-panel-surface p-4">
              <label className="flex items-center justify-between gap-4">
                <span>
                  <span className="block text-sm font-medium text-ink">Which day are you planning?</span>
                  <span className="text-xs text-ink-faint">GapPlan keeps each day's capacity separate.</span>
                </span>
                <select
                  value={preview.selectedDay}
                  onChange={(e) => {
                    const result = parseTimetableCSV(preview.rawText, e.target.value);
                    setPreview((p) => ({ ...p, ...result }));
                  }}
                  className="rounded-lg border border-panel-line bg-panel-bg px-3 py-2 text-sm text-ink outline-none focus:border-energy-normal"
                  aria-label="Choose timetable day"
                >
                  {preview.days.map((day) => <option key={day} value={day}>{day}</option>)}
                </select>
              </label>
            </div>
          )}
          {preview.errors.length > 0 && (
            <div className="rounded-lg border border-pressure-mid/40 bg-pressure-mid/10 p-3 text-xs text-ink-muted">
              {preview.errors.map((e, i) => (
                <div key={i}>{e}</div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-panel-line bg-panel-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-medium text-ink">Detected gaps from {preview.fileName}{preview.selectedDay ? ` · ${preview.selectedDay}` : ""}</div>
              <span className="text-xs text-ink-faint">{preview.gaps.length} found</span>
            </div>

            {preview.gaps.length === 0 ? (
              <div className="text-sm text-ink-muted">No free gaps detected — your classes may fill the whole 8am–10pm window.</div>
            ) : (
              <div className="space-y-2">
                {preview.gaps.map((g, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-panel-bg px-3 py-2 text-sm">
                    <span className="font-mono text-ink">{g.start} – {g.end}</span>
                    <span className="text-ink-muted">{g.energy} energy · {formatHours(gapDurationHours(g))}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {preview.gaps.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => confirmImport("add")}
                className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-panel-bg hover:opacity-90"
              >
                Add to my {gaps.length} existing gap{gaps.length === 1 ? "" : "s"}
              </button>
              <button
                onClick={() => confirmImport("replace")}
                className="rounded-lg border border-panel-line px-4 py-2 text-sm text-ink-muted hover:text-ink"
              >
                Replace all gaps with these
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
