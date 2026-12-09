const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("client summary menu and workspace are mounted into the visible Hasil Asesmen dashboard tab", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /const clientSummaryMenu = document\.getElementById\("client-summary-menu"\)/);
  assert.match(dashboard, /const clientSummaryWorkspace = document\.getElementById\("client-summary-workspace"\)/);
  assert.match(dashboard, /id:"documentation",label:"Hasil Asesmen"[\s\S]*?nodes:\[clientSummaryMenu,clientSummaryWorkspace,documentation\]/);
  assert.match(dashboard, /section\.nodes\.forEach\(node=>\{if\(node\)page\.appendChild\(node\);\}\)/);
});

test("Hasil Asesmen contains ordered psychological-test and research result submenus", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /data-results-tab="psychological"[\s\S]*?>1\. Hasil Alat Test Psikologi/);
  assert.match(dashboard, /data-results-tab="research"[\s\S]*?>2\. Hasil Asesmen Klinis &amp; Psikososial HIV/);
  assert.match(dashboard, /assessment-results-psychological/);
  assert.match(dashboard, /assessment-results-research/);
});

test("psychological results include summary content in the three answer sections and editable observation fields", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /1\. Identitas Klien/);
  assert.match(dashboard, /1\. Ringkasan Hasil Skor & Hasil Instrumen/);
  assert.match(dashboard, /2\. Rekomendasi Arah Intervensi Klinis/);
  assert.match(dashboard, /3\. Hasil Akhir Sementara dan Observasi Lanjutan/);
  assert.match(dashboard, /api\/client-psychological-summary\?clientId=/);
  assert.match(dashboard, /summaryForm\.assessment_highlights/);
  assert.match(dashboard, /summaryPlan\.next_session_focus/);
  assert.match(dashboard, /summaryForm\.diagnostic_or_working_statement/);
  assert.match(dashboard, /ClinicalReportStatusManager\.saveSections/);
  assert.match(dashboard, /clinicalIssuesAndFollowUp:observationEditor\.value/);
  assert.match(dashboard, /Number\(reportRecord\.editRevision\)\|\|0/);
  assert.match(dashboard, /scoringResult/);
});

test("first psychological results submenu exposes the authenticated client list instead of a hidden legacy panel", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /resultsPanel\.className="glass-panel rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"/);
  assert.doesNotMatch(dashboard, /resultsPanel\.className="hidden"/);
  assert.match(dashboard, /id="clients-results-list"/);
  assert.match(dashboard, /async function loadSubmittedClients\(\)/);
  assert.match(dashboard, /if\(selected==="documentation" \|\| selected==="overview"\)loadSubmittedClients\(\)/);
});

test("dashboard recovery never moves the psychological results list outside its first submenu", () => {
  const recovery = fs.readFileSync("dashboard-recovery.js", "utf8");
  assert.match(recovery, /function ensureResultsSubmenus\(host\)/);
  assert.match(recovery, /results\.parentElement !== sections\.psychological\) sections\.psychological\.appendChild\(results\)/);
  assert.match(recovery, /assessment-results-psychological/);
  assert.match(recovery, /assessment-results-research/);
  assert.match(recovery, /data-results-tab="psychological"/);
  assert.match(recovery, /data-results-tab="research"/);
});

test("dashboard recovery loads client list and renders session 1–3 results even when the primary dashboard wiring is absent", () => {
  const recovery = fs.readFileSync("dashboard-recovery.js", "utf8");
  assert.match(recovery, /async function loadResultsFallback\(\)/);
  assert.match(recovery, /fetch\("\/api\/clients"/);
  assert.match(recovery, /fetch\("\/api\/client-session\?clientId="/);
  assert.match(recovery, /await renderFallbackClientResult\(client, detailPayload\.record \|\| \{\}\)/);
  assert.match(recovery, /window\.refreshSubmittedClients = loadResultsFallback/);
  assert.match(recovery, /createResultsPanel\(existingDocumentationPage\)/);
  assert.match(recovery, /activateResultsFallback\(\)/);
});

test("psychological results only include the three requested questionnaire sessions", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /const resultSessionKeys=\["sesi1","sesi2","sesi3"\]/);
  assert.match(dashboard, /resultSessionKeys\.forEach\(sessionKey/);
  assert.match(dashboard, /resultSessions=\(client\.sessions\|\|\[\]\)\.filter\(x=>\["sesi1","sesi2","sesi3"\]\.includes\(x\)\)/);
});

test("recovered results also load the summary and persist counselor observations", () => {
  const recovery = fs.readFileSync("dashboard-recovery.js", "utf8");
  assert.match(recovery, /Belum ada hasil Alat Test Psikologi/);
  assert.match(recovery, /api\/client-psychological-summary\?clientId=/);
  assert.match(recovery, /summaryForm\.assessment_highlights/);
  assert.match(recovery, /ClinicalReportStatusManager\.saveSections/);
  assert.match(recovery, /clinicalIssuesAndFollowUp: observationEditor\.value/);
  assert.match(recovery, /3\. Hasil Akhir Sementara dan Observasi Lanjutan/);
});


test("clinical Sesi 1 and Sesi 2 results are rendered inside Hasil Alat Test Psikologi", () => {
  const clinical = fs.readFileSync("clinical-assessment-dashboard.js", "utf8");
  assert.match(clinical, /document\.querySelector\("#assessment-results-psychological"\)\s*\|\|\s*document\.querySelector\("#assessment-results-content"\)/);
  assert.match(clinical, /document\.querySelector\("#clinical-assessment-results"\)/);
  assert.match(clinical, /results\.appendChild\(shell\)/);
  assert.match(clinical, /Hasil Sesi 1 dan Sesi 2 ditampilkan terpisah/);
  assert.match(clinical, /\[data-results-tab="psychological"\]/);
});

test("HIV and psychosocial HIV K1/K2 results remain inside the second results submenu", () => {
  const hiv = fs.readFileSync("hiv-psychosocial-dashboard.js", "utf8");
  const recovery = fs.readFileSync("dashboard-recovery.js", "utf8");
  assert.match(hiv, /document\.querySelector\("#assessment-results-research"\)/);
  assert.match(hiv, /resultsHost\.parentElement!==resultsPanel/);
  assert.match(recovery, /const researchHost = byId\("hiv-psychosocial-results"\)/);
  assert.match(recovery, /researchHost\.parentElement !== research/);
  assert.match(recovery, /const clinicalResults = byId\("clinical-assessment-results"\)/);
  assert.match(recovery, /clinicalResults\.parentElement !== psychological/);
  assert.match(recovery, /2\. Hasil Asesmen Klinis &amp; Psikososial HIV/);
});


test("clinical assessment results include editable score summary, intervention direction, SOAP notes, and save action", () => {
  const dashboard = fs.readFileSync("clinical-assessment-dashboard.js", "utf8");
  const worker = fs.readFileSync("worker.js", "utf8");
  assert.match(dashboard, /1\. Ringkasan Skor & Hasil Instrumen/);
  assert.match(dashboard, /2\. Rekomendasi Arah Intervensi Klinis/);
  assert.match(dashboard, /3\. Observasi Lanjutan sesuai SOAP/);
  assert.match(dashboard, /Subjective \(Subjektif\)/);
  assert.match(dashboard, /Objective \(Objektif\)/);
  assert.match(dashboard, /Assessment \(Analisis\)/);
  assert.match(dashboard, /Plan \(Rencana\)/);
  assert.match(dashboard, /Simpan Hasil Asesmen/);
  assert.match(dashboard, /clinicalSummary/);
  assert.match(worker, /readJson\(request,65536\)/);
  assert.match(worker, /interventionRecommendations/);
  assert.match(worker, /clinicalSummary,?/);
  assert.match(worker, /record\.review = Object\.assign\(\{\},previousReview/);
});

test("clinical SOAP fields are stored with the individual assessment review and validated on the server", () => {
  const worker = fs.readFileSync("worker.js", "utf8");
  assert.match(worker, /const fields = \["S","O","A","P"\]/);
  assert.match(worker, /source\.interventionRecommendations\.length > 10000/);
  assert.match(worker, /soap\[field\]\.length > 6000/);
  assert.match(worker, /clinicalSummary,/);
  assert.match(worker, /"clinical_summary_and_soap_saved"/);
});
