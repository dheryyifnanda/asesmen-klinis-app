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
