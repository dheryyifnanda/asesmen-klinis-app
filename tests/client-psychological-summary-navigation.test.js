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
  assert.match(dashboard, /data-results-tab="research"[\s\S]*?>2\. Hasil Asesmen Klaster Penelitian HIV, IMS &amp; Sikap Sosial/);
  assert.match(dashboard, /assessment-results-psychological/);
  assert.match(dashboard, /assessment-results-research/);
});

test("psychological session results show identity, scoring, intervention and provisional observation sections without raw questionnaire items", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /1\. Identitas Klien/);
  assert.match(dashboard, /2\. Hasil Skoring & Hasil Instrumen/);
  assert.match(dashboard, /3\. Rekomendasi Arah Intervensi Klinis/);
  assert.match(dashboard, /Akhir Hasil Sementara dan Observasi Lanjutan/);
  assert.match(dashboard, /Provider harus lolos verifikasi keamanan dan persetujuan klien per provider\/per sesi/);
});

test("first psychological results submenu exposes the authenticated client list instead of a hidden legacy panel", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /resultsPanel\.className="space-y-3"/);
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
  assert.match(recovery, /renderFallbackClientResult\(client, detailPayload\.record \|\| \{\}\)/);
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

test("recovered result details show no-data and multi-provider safety states instead of blank panels", () => {
  const recovery = fs.readFileSync("dashboard-recovery.js", "utf8");
  assert.match(recovery, /Belum ada hasil Alat Test Psikologi/);
  assert.match(recovery, /Analisis AI multi-provider belum diaktifkan untuk data klinis/);
  assert.match(recovery, /Persetujuan klien dan verifikasi keamanan/);
});
