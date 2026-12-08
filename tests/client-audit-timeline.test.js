const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const workspace = fs.readFileSync("client-records.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");

test("clinical client workspace exposes a dedicated activity-history tab and panel", () => {
  assert.match(workspace, /"Riwayat Aktivitas"/);
  assert.match(workspace, /"audit"\]\[i\]/);
  assert.match(workspace, /id:"cw-panel-"\+name/);
  assert.match(workspace, /if\(name==="audit"\)loadClinicalAudit\(\)/);
});

test("activity history loads only the selected client's authenticated server audit endpoint", () => {
  assert.match(workspace, /request\("\/api\/clinical-audit\?clientId="\+encodeURIComponent\(requestedClientId\)\)/);
  assert.match(workspace, /const requestedClientId=selected\.clientId/);
  assert.match(workspace, /selected\.clientId!==requestedClientId/);
  assert.match(workspace, /cache:"no-store"/);
  assert.match(workspace, /Authorization/);
});

test("activity timeline displays only timestamp, action and actor, never free-text audit fields", () => {
  const start = workspace.indexOf("async function loadClinicalAudit()");
  const end = workspace.indexOf("\n    function assessmentContext", start);
  assert.ok(start >= 0 && end > start, "audit loader exists before assessment context");
  const loader = workspace.slice(start, end);
  assert.match(loader, /entry&&entry\.at/);
  assert.match(loader, /entry&&entry\.action/);
  assert.match(loader, /entry&&entry\.actor/);
  assert.doesNotMatch(loader, /entry\.fields|JSON\.stringify\(entry/);
  assert.match(workspace, /textContent=v/);
});

test("audit endpoint requires counselor authentication and bounds returned history", () => {
  const start = worker.indexOf("async function handleGetClinicalAudit");
  const end = worker.indexOf("\n\nconst CLINICAL_REPORT_SECTION_KEYS", start);
  assert.ok(start >= 0 && end > start, "audit API handler exists");
  const handler = worker.slice(start, end);
  assert.match(handler, /authenticateCounselor\(request, env\)/);
  assert.match(handler, /validClientId\(clientId\)/);
  assert.match(handler, /entries\.slice\(0, 100\)/);
  assert.match(worker, /entries\.slice\(0, 100\)/);
});

test("audit timeline reports empty and failed states without leaking audit payloads", () => {
  assert.match(workspace, /Belum ada aktivitas yang tercatat untuk klien ini/);
  assert.match(workspace, /Riwayat aktivitas gagal dimuat/);
  assert.match(workspace, /Isi catatan klinis dan rincian sensitif tidak ditampilkan/);
});
