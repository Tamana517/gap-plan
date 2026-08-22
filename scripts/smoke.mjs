import { JSDOM } from "jsdom";
import fs from "fs";
import path from "path";

const distDir = path.resolve("dist");
const bundlePath = fs.readdirSync(path.join(distDir, "assets")).find((f) => f.endsWith(".js"));

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost/",
  pretendToBeVisual: true,
  runScripts: "dangerously",
  resources: "usable",
});

const { window } = dom;

// Polyfills jsdom is missing
window.requestAnimationFrame = (cb) => setTimeout(cb, 0);
window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
window.scrollTo = () => {};
window.HTMLCanvasElement.prototype.getContext = () => null; // recharts guards against null

global.window = window;
global.document = window.document;
Object.defineProperty(global, "navigator", { value: window.navigator, configurable: true });
global.localStorage = window.localStorage;
global.requestAnimationFrame = window.requestAnimationFrame;
global.location = window.location;

let failed = false;
window.addEventListener("error", (e) => {
  console.error("RUNTIME ERROR:", e.error?.stack || e.message);
  failed = true;
});
window.onunhandledrejection = (e) => {
  console.error("UNHANDLED REJECTION:", e.reason);
  failed = true;
};

let code = fs.readFileSync(path.join(distDir, "assets", bundlePath), "utf-8");
// import.meta is a parse-time SyntaxError outside of a module; this bundle
// has zero real uses of it (no dynamic import()/env access on this path),
// so a textual stand-in is safe for a script-mode eval smoke test.
code = code.replaceAll("import.meta.url", '"http://localhost/"').replaceAll("import.meta.resolve", "(()=>{})");
try {
  window.eval(code);
} catch (e) {
  console.error("SYNC EVAL ERROR:", e.stack || e.message);
  failed = true;
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  await wait(400);
  const root = window.document.getElementById("root");
  console.log("--- after initial mount ---");
  console.log("has 'My Tasks' heading:", root.textContent.includes("My Tasks"));
  console.log("has sidebar nav 'Next Best Action':", root.textContent.includes("Next Best Action"));
  console.log("has Load demo data button:", root.textContent.includes("Load demo data"));
  const themeBtn = Array.from(root.querySelectorAll("button")).find((b) => b.getAttribute("aria-label")?.includes("theme"));
  if (!themeBtn) { console.error("FAIL: theme toggle not found"); failed = true; } else { themeBtn.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await wait(100); console.log("theme toggle works:", window.document.documentElement.dataset.theme === "light"); }

  // Click "Load demo data"
  const demoBtn = Array.from(root.querySelectorAll("button")).find((b) => b.textContent.includes("Load demo data"));
  if (!demoBtn) {
    console.error("FAIL: demo button not found");
    failed = true;
  } else {
    demoBtn.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  }
  await wait(300);
  console.log("--- after demo data load ---");
  console.log("has DBMS Assignment task:", root.textContent.includes("DBMS Assignment"));
  console.log("has pressure readout (not em-dash):", !root.textContent.includes("System pressure—"));

  // Navigate to Next Best Action
  const nextLink = Array.from(root.querySelectorAll("a")).find((a) => a.textContent.includes("Next Best Action"));
  if (!nextLink) {
    console.error("FAIL: Next Best Action link not found");
    failed = true;
  } else {
    nextLink.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  }
  await wait(300);
  console.log("--- after navigating to /next ---");
  console.log("has risk explanation:", root.textContent.includes("scheduler uses real time left"));
  console.log("has DBMS Assignment in plan:", root.textContent.includes("DBMS Assignment"));
  console.log("has Log button:", root.textContent.includes("Log"));

  const markDoneBtn = Array.from(root.querySelectorAll("button")).find((b) => b.textContent.includes("Log") && b.textContent.match(/min|hr/));
  if (markDoneBtn) {
    markDoneBtn.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    await wait(200);
    console.log("after logging progress, plan still has progress state:", root.textContent.includes("remaining"));
  } else {
    console.error("FAIL: no Mark done button found");
    failed = true;
  }

  // Navigate to Dashboard
  const dashLink = Array.from(root.querySelectorAll("a")).find((a) => a.textContent.includes("Dashboard"));
  dashLink.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  await wait(400);
  console.log("--- after navigating to /dashboard ---");
  console.log("has 'Gap streak':", root.textContent.includes("Gap streak"));
  console.log("has svg chart:", root.querySelectorAll("svg.recharts-surface").length > 0);

  // Navigate to Gaps, simulate drag-create
  const gapsLink = Array.from(root.querySelectorAll("a")).find((a) => a.textContent.includes("My Gaps"));
  gapsLink.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  await wait(300);
  console.log("--- after navigating to /gaps ---");
  const strip = root.querySelector(".cursor-crosshair");
  console.log("has timeline strip:", !!strip);
  if (strip) {
    strip.getBoundingClientRect = () => ({ left: 0, width: 1000, top: 0, height: 80, right: 1000, bottom: 80 });
    strip.dispatchEvent(new window.MouseEvent("mousedown", { bubbles: true, clientX: 300 }));
    await wait(50); // let the useEffect that attaches window listeners commit, like a real mouse move would
    window.dispatchEvent(new window.MouseEvent("mousemove", { bubbles: true, clientX: 400 }));
    await wait(50);
    window.dispatchEvent(new window.MouseEvent("mouseup", { bubbles: true, clientX: 400 }));
    await wait(300);
    console.log("gap count after drag:", root.querySelectorAll("[data-block]").length);
  }

  // Navigate to Import page
  const importLink = Array.from(root.querySelectorAll("a")).find((a) => a.textContent.includes("Import Timetable"));
  importLink.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  await wait(300);
  console.log("--- after navigating to /import ---");
  console.log("has dropzone text:", root.textContent.includes("Drop your timetable CSV"));

  console.log(failed ? "\nSMOKE TEST: FAILED" : "\nSMOKE TEST: PASSED");
  process.exit(failed ? 1 : 0);
}

main();
