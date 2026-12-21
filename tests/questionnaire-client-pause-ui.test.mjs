import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const app = fs.readFileSync("app.js", "utf8");
const bundle = fs.readFileSync("app-v20261210.js", "utf8");
const workflow = fs.readFileSync("psych-tools-workflow.js", "utf8");
const workflowV3 = fs.readFileSync("psych-tools-workflow-htp-v3.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const serviceWorker = fs.readFileSync("sw-v11.js", "utf8");
const readme = fs.readFileSync("README.md", "utf8");

test("general questionnaire catalog is marked paused in both application sources", () => {
  for (const source of [app, bundle]) {
    assert.ok(source.includes("const QUESTIONNAIRE_ENTRY_ENABLED = false;"));
    assert.ok(source.includes('enabled: QUESTIONNAIRE_ENTRY_ENABLED, status: QUESTIONNAIRE_ENTRY_ENABLED ? "available" : "paused"'));
    assert.ok(source.includes('statusLabel: QUESTIONNAIRE_ENTRY_ENABLED ? "Siap dibagikan" : "Pengisian dijeda"'));
    assert.ok(source.includes('if (!QUESTIONNAIRE_ENTRY_ENABLED) throw new Error("Penerbitan tautan kuesioner umum sedang dijeda (HTTP 410).'));
  }
});

test("counselor questionnaire cards explain the HTTP 410 pause and omit issue controls", () => {
  for (const source of [workflow, workflowV3]) {
    assert.ok(source.includes("Katalog memuat 25 sesi kuesioner; pengisian umum dan penerbitan tautan sedang dijeda oleh pengaman server (HTTP 410)."));
    assert.ok(source.includes("Pengisian umum Sesi 1–25 dan penerbitan tautan sedang dijeda (HTTP 410)."));
    assert.ok(!source.includes("Sesi 1–25 dapat dibagikan secara terpisah"));
    assert.ok(source.includes("if (item.enabled && /^sesi(?:[1-9]|1[0-9]|2[0-5])$/.test(item.key))"));
  }
});

test("served application and installed PWA request the refreshed paused-state assets", () => {
  assert.ok(html.includes("app-v20261210.js?v=20261221-questionnaire-pause-ui-v1"));
  assert.ok(html.includes("psych-tools-workflow-htp-v3.js?v=20261221-questionnaire-pause-ui-v1"));
  assert.ok(serviceWorker.includes("asesmen-klinis-shell-v79-questionnaire-pause-ui-v1-"));
  assert.ok(serviceWorker.includes("/app-v20261210.js?v=20261221-questionnaire-pause-ui-v1"));
  assert.ok(serviceWorker.includes("/psych-tools-workflow-htp-v3.js?v=20261221-questionnaire-pause-ui-v1"));
});

test("README distinguishes the 25-session code catalog from active respondent intake", () => {
  assert.ok(readme.includes("endpoint penerbitan/pemulihan tautan umum dan pengiriman formulir kepribadian saat ini ditolak server dengan HTTP 410"));
  assert.ok(!readme.includes("Sesi 1–15 merupakan formulir aktif untuk dibagikan"));
  assert.ok(!readme.includes("Tautan kuesioner Sesi 1–15 diterbitkan secara terpisah"));
});
