/**
 * store.js — thin localStorage wrapper. This is the only file that would
 * change if GapPlan grows a real backend; every other module goes through
 * AppState, which goes through here.
 */
const KEYS = {
  tasks: "gapplan.tasks",
  gaps: "gapplan.gaps",
  history: "gapplan.history",
  theme: "gapplan.theme",
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.error("Store read failed", key, e);
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Store write failed", key, e);
  }
}

export const Store = {
  getTasks: () => read(KEYS.tasks, []),
  saveTasks: (tasks) => write(KEYS.tasks, tasks),

  getGaps: () => read(KEYS.gaps, []),
  saveGaps: (gaps) => write(KEYS.gaps, gaps),

  getHistory: () => read(KEYS.history, []),
  saveHistory: (history) => write(KEYS.history, history),

  getTheme: () => read(KEYS.theme, "dark") === "light" ? "light" : "dark",
  saveTheme: (theme) => write(KEYS.theme, theme),

  uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
};
