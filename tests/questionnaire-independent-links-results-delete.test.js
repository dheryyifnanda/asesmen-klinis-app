const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const app = fs.readFileSync("app.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
const hub = fs.readFileSync("lgbtq-hiv-awareness-hub.js", "utf8");
const records = fs.readFileSync("client-records.js", "utf8");
const journalPage = fs.readFileSync("jurnal/index.html", "utf8");
const journalClient = fs.readFileSync("client-journaling.js", "utf8");

test("all old questionnaire link-generation and permission APIs are retired", () => {
  assert.match(worker, /\["\/api\/allow-session","\/api\/allow-questionnaire","\/api\/questionnaire-link"\]\.includes\(url\.pathname\)/);
  assert.match(worker, /Seluruh kuisioner sedang dinonaktifkan untuk penggantian/);
  assert.match(worker, /Pengisian kuisioner klien sedang dinonaktifkan untuk penggantian/);
  assert.match(worker, /Pengiriman kuisioner klien sedang dinonaktifkan untuk penggantian/);
  assert.match(app, /function showQuestionnairesDisabled\(\)/);
  assert.match(app, /showQuestionnairesDisabled\(\);/);
  assert.match(html, /id="questionnaires-disabled-notice"/);
  assert.match(html, /id="retired-questionnaire-controls"/);
  assert.doesNotMatch(html, /Salin Link Kuesioner Sesi [123]/);
  assert.doesNotMatch(html, /Salin Link LGBTQ\+ DAN HIV AWARENESS/);
  assert.doesNotMatch(html, /Salin Link Penelitian HIV, IMS, dan Sikap Sosial/);
});

test("old questionnaire submissions are blocked while counselor access to saved records remains", () => {
  const readGate = worker.match(/if \(accessRole !== "counselor"\) return jsonResponse\(\{ ok:false, disabled:true, message:"Pengisian kuisioner klien sedang dinonaktifkan untuk penggantian\. Jurnaling Klien tetap tersedia\." \}, 410\);/g) || [];
  const writeGate = worker.match(/if \(accessRole !== "counselor"\) return jsonResponse\(\{ ok:false, disabled:true, message:"Pengiriman kuisioner klien sedang dinonaktifkan untuk penggantian\. Jurnaling Klien tetap tersedia\." \}, 410\);/g) || [];
  assert.equal(readGate.length, 1);
  assert.equal(writeGate.length, 1);
  assert.match(worker, /if \(accessRole !== "counselor"\) \{/);
  assert.match(worker, /const packetRaw = await env\.ASESMEN_KV\.get\("clinical-packet:" \+ clientId\)/);
});

test("new HIV/psychosocial result panel replaces the cluster archive UI and retains the legacy data module", () => {
  const newDashboard = fs.readFileSync("hiv-psychosocial-dashboard.js", "utf8");
  const core = fs.readFileSync("hiv-psychosocial-core.js", "utf8");
  const report = fs.readFileSync("integrated-assessment-report.js", "utf8");
  assert.doesNotMatch(dashboard, /Hasil Asesmen Klinis &amp; Psikososial HIV/);
  assert.doesNotMatch(dashboard, /id = "hiv-psychosocial-results"/);
  assert.ok(report.includes("Apakah Anda ingin menyertakan arsip asesmen HIV/psikososial"));
  assert.doesNotMatch(dashboard, /Arsip Hasil Klaster HIV, IMS & Sikap Sosial/);
  assert.doesNotMatch(dashboard, /resultsOnly:true/);
  assert.doesNotMatch(dashboard, /lgbtq-hiv-awareness-menu-container/);
  assert.doesNotMatch(dashboard, /btn-affirmative-ai-analysis/);
  assert.match(newDashboard, /hiv-psychosocial-link-tools/);
  assert.match(newDashboard, /SESI AKTIF/);
  assert.match(newDashboard, /K1 — ODHIV \\(21 item\\) dan K2 — Masyarakat \\(24 butir\\)/);
  assert.match(newDashboard, /Buat tautan K1/);
  assert.match(newDashboard, /Buat tautan K2/);
  assert.match(newDashboard, /hiv-k1-human-coverage/);
  assert.match(newDashboard, /\/api\/hiv-psychosocial\/link/);
  assert.match(newDashboard, /hiv-psychosocial-results-ui/);
  assert.match(newDashboard, /renderReportEditor/);
  assert.match(hub, /function resultsHtml\(\)/);
  assert.match(core, /function scoreK1/);
  assert.match(core, /function scoreK2/);
});
test("Jurnaling Klien page, client module, examiner panel and API remain intact", () => {
  assert.match(dashboard, /createExaminerPanel\(\)/);
  assert.match(dashboard, /nodes:\[summary,journalPanel\]/);
  assert.match(dashboard, /nodes:\[sessionTools\]/);
  assert.match(journalPage, /client-journal-root/);
  assert.match(journalPage, /client-journaling-v20261210\.js/);
  assert.match(journalClient, /window\.ClientJournaling=/);
  assert.match(worker, /\["\/api\/journal\/30days","\/api\/journal\/30days\/feedback","\/api\/journal\/30days\/signal"\]/);
  assert.match(worker, /async function handleClientJournal30\(/);
});

test("clinical workspace remains in Rekam Klien and delete actions remain unchanged", () => {
  assert.match(records, /dashboard-section-adult-record/);
  assert.match(records, /deleteClientFromList\(c\.clientId\)/);
  assert.match(records, /cw-delete-client/);
  assert.match(dashboard, /remove\.textContent="Hapus"/);
  assert.match(dashboard, /method:"DELETE"/);
});
