const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const workspace = fs.readFileSync("client-records.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const adultRecord = fs.readFileSync("rekam-klinis-dewasa.js", "utf8");
const awareness = fs.readFileSync("lgbtq-hiv-awareness-hub.js", "utf8");

test("selecting a client expands clinical detail to the full workspace width", () => {
  assert.match(workspace, /cw-focus-detail/);
  assert.match(workspace, /cw-list-card/);
  assert.match(workspace, /cw-back-list/);
  assert.match(workspace, /grid-template-columns:minmax\(0,1fr\)/);
  assert.match(workspace, /min-height:clamp\(230px,34dvh,460px\)/);
  assert.match(workspace, /min-height:clamp\(220px,38dvh,420px\)/);
  assert.ok(html.includes("client-records.js?v=6"));
  assert.ok(html.includes("lgbtq-hiv-awareness-hub.js?v=20261208-client-links3"));
});

test("user-facing analysis copy no longer shows DRAF AI or (Tanpa AI) labels", () => {
  for (const [name, source] of Object.entries({ workspace, html, app, worker, adultRecord, awareness })) {
    assert.doesNotMatch(source, /DRAF AI|Draf AI|\(Tanpa AI\)/i, name);
  }
  assert.ok(workspace.includes("Belum disahkan • Wajib ditinjau dan disahkan konselor."));
  assert.ok(worker.includes('provider: "Aturan Deterministik"'));
});
