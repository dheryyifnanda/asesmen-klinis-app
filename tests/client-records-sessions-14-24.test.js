const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const report = fs.readFileSync("client-records-v20261210.js", "utf8");
const alias = fs.readFileSync("client-records.js", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const serviceWorker = fs.readFileSync("sw-v11.js", "utf8");

test("counselor report enumerates every configured session through session 24", () => {
  assert.match(report, /const candidates=configured\.length\?configured:Array\.from\(\{length:24\}/);
  assert.match(report, /2\[0-4\]/);
  assert.match(report, /number<=24/);
  assert.match(report, /Urutan sesi selalu Sesi 1–24/);
  assert.equal(alias, report, "legacy report alias must stay byte-for-byte synchronized");
  for (let n = 14; n <= 24; n++) {
    assert.ok(app.includes("sesi" + n + ":{key:\"sesi" + n + "\""), "missing app configuration for session " + n);
  }
});

test("report sections use the same 1–24 session list for scores, analysis drafts and intervention recommendations", () => {
  assert.match(report, /const sessionKeys=orderedSessionKeys\(\)/);
  assert.match(report, /const clinicalBySession=new Map\(sessionKeys\.map/);
  assert.match(report, /sessionKeys\.forEach\(sessionKey=>\{/);
  assert.match(report, /const recordSessionsByKey=new Map\(sessionKeys\.map/);
  assert.match(report, /number>=1&&number<=24/);
});

test("service worker refreshes the report asset and cache namespace", () => {
  assert.match(serviceWorker, /asesmen-klinis-shell-v49-no-special-questionnaires-v4-/);
  assert.match(serviceWorker, /client-records-v20261210\.js\?v=20261213-sessions24-report-v1/);
});
