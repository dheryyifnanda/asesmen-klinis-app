import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const app=fs.readFileSync("app.js","utf8"),bundle=fs.readFileSync("app-v20261210.js","utf8");
const workflow=fs.readFileSync("psych-tools-workflow.js","utf8"),workflowV3=fs.readFileSync("psych-tools-workflow-htp-v3.js","utf8");
const html=fs.readFileSync("index.html","utf8"),sw=fs.readFileSync("sw-v11.js","utf8"),readme=fs.readFileSync("README.md","utf8");
test("client policy opens sessions 1-24 as exploratory and excludes session 25",()=>{
 for(const source of [app,bundle]){
  assert.ok(source.includes("sessionNumber <= 24"));
  assert.ok(source.includes('mode: enabled ? "exploratory" : "excluded"'));
  assert.ok(source.includes("Sesi 25 dikeluarkan dari pengisian klien"));
  assert.ok(source.includes("Hasil tidak menggantikan wawancara profesional"));
 }
});
test("counselor catalog describes the approved intake scope",()=>{
 for(const source of [workflow,workflowV3]){
  assert.ok(source.includes("Sesi 1–24 terbuka untuk pengisian klien secara eksploratif dan non-diagnostik"));
  assert.ok(source.includes("Sesi 25 tidak tersedia untuk pengisian klien"));
 }
});
test("HTML and PWA request refreshed policy and autosave assets",()=>{
 assert.ok(html.includes("app-v20261210.js?v=20261222-session-1-24-exploratory-v1"));
 assert.ok(html.includes("psych-tools-workflow-htp-v3.js?v=20261222-session-1-24-exploratory-v1"));
 assert.ok(html.includes("clinical-hub-bootstrap.js?v=16-session25-client-queue-exclusion"));
 assert.ok(sw.includes("asesmen-klinis-shell-v80-session-1-24-exploratory-v1-"));
 assert.ok(sw.includes("/clinical-hub-bootstrap.js?v=16-session25-client-queue-exclusion"));
});
test("README records the owner-approved session scope",()=>{
 assert.ok(readme.includes("Sesi 1–24 dibuka untuk pengisian klien sebagai eksplorasi non-diagnostik"));
 assert.ok(readme.includes("Sesi 25 dikeluarkan dari pengisian klien"));
});
