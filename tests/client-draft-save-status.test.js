const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const bootstrap = fs.readFileSync("clinical-hub-bootstrap.js", "utf8");

test("client questionnaire shows accessible draft-save status feedback", () => {
  assert.match(html, /id="client-draft-sync-status"/);
  assert.match(html, /role="status" aria-live="polite"/);
  assert.ok(html.includes("app.js?v=20"));
  assert.ok(html.includes("clinical-hub-bootstrap.js?v=3"));
  assert.ok(app.includes('addEventListener("clinical:client-draft-status"'));
  assert.ok(app.includes('node.textContent = String(detail.message || "Status penyimpanan draf belum tersedia.")'));
});

test("secure local draft queue reports queued, server-saved, and failed states", () => {
  assert.ok(bootstrap.includes('notifyClientDraftStatus("warning", "Draf tersimpan terenkripsi di perangkat; menunggu sinkronisasi server.", target)'));
  assert.ok(bootstrap.includes('notifyClientDraftStatus("success", "Draf jawaban tersimpan di server.", target)'));
  assert.ok(bootstrap.includes('notifyClientDraftStatus("error", "Penyimpanan offline terenkripsi tidak tersedia di browser ini.'));
  assert.ok(bootstrap.includes('Draf belum terkonfirmasi tersimpan di server:'));
  assert.ok(bootstrap.includes('clientFallbackChain = clientFallbackChain.catch'));
});

test("clinical questionnaire fallback never stores plaintext submissions in localStorage", () => {
  assert.match(bootstrap, /storeEncrypted\(target\.clientId/);
  assert.doesNotMatch(bootstrap, /localStorage\.setItem\([^\n]*submission/);
  assert.match(bootstrap, /Never fall back to plaintext local storage/);
});
