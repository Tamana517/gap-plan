import handler from "../api/breakdown.js";
let failed = false;
function check(label, condition) { console.log(`${condition ? "PASS" : "FAIL"} — ${label}`); if (!condition) failed = true; }
function mockReq(method, body) { return { method, body, headers: { "x-forwarded-for": "test-security" } }; }
function mockRes() { let statusCode = 200, payload; return { statusCode, payload, setHeader() {}, status(code){ this.statusCode=code; return this; }, json(value){ this.payload=value; return this; } }; }

process.env.ANTHROPIC_API_KEY = "test-only";
let res = mockRes(); await handler(mockReq("GET", {}), res); check("GET is rejected", res.statusCode === 405);
res = mockRes(); await handler(mockReq("POST", { task: { name: "", effortHours: 1, deadline: "2026-08-23T10:00" } }), res); check("missing task name is rejected", res.statusCode === 400);
res = mockRes(); await handler(mockReq("POST", { task: { name: "x".repeat(201), effortHours: 1, deadline: "2026-08-23T10:00" } }), res); check("oversized task name is rejected", res.statusCode === 400);
res = mockRes(); await handler(mockReq("POST", { task: { name: "Valid", effortHours: 101, deadline: "2026-08-23T10:00" } }), res); check("excessive effort is rejected", res.statusCode === 400);
delete process.env.ANTHROPIC_API_KEY;
res = mockRes(); await handler(mockReq("POST", { task: { name: "Valid", effortHours: 1, deadline: "2026-08-23T10:00" } }), res); check("missing API key fails safely", res.statusCode === 503);
console.log(failed ? "\nSECURITY TESTS: FAILED" : "\nSECURITY TESTS: PASSED");
process.exit(failed ? 1 : 0);
