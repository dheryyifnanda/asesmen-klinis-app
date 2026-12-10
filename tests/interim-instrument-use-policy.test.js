const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const policy = fs.readFileSync("docs/INTERIM-INSTRUMENT-USE-POLICY.md", "utf8");
const dashboard = fs.readFileSync("clinical-assessment-dashboard.js", "utf8");
const catalogSource = fs.readFileSync("additional-assessment-catalog.js", "utf8");
const appSource = fs.readFileSync("app.js", "utf8");
const workerSource = fs.readFileSync("worker.js", "utf8");
const hivWorkerSource = fs.readFileSync("hiv-psychosocial-worker.js", "utf8");
const readme = fs.readFileSync("README.md", "utf8");

test("interim policy does not activate additional instruments without complete rights and validation evidence", () => {
  assert.ok(policy.includes("MSPSS 12 butir"));
  assert.ok(policy.includes("Bersyarat — belum aktif"));
  assert.ok(policy.includes("CDC-Kaiser ACE"));
  assert.ok(policy.includes("C-SSRS"));
  assert.ok(policy.includes("Menunggu verifikasi — nonaktif"));
  assert.ok(policy.includes("WHODAS 2.0"));
  assert.ok(policy.includes("Menunggu lisensi/konfirmasi — nonaktif"));
  assert.ok(policy.includes("Sesi 1–4 masih tercantum dalam skema/kode lama, tetapi tidak otomatis tersedia"));
  assert.ok(policy.includes("Sesi 5–12 dan katalog legacy tetap nonaktif"));
  assert.ok(policy.includes("hak digital/terjemahan"));
});

test("additional catalog remains fail-closed and UI explains instrument-level readiness", () => {
  const window = {};
  vm.runInNewContext(catalogSource, { window });
  const catalog = window.ADDITIONAL_SESSION_CATALOG;
  assert.equal(catalog.length, 9);
  assert.ok(catalog.every(entry => entry.enabled === false));
  assert.ok(catalog.every(entry => ["pending_validation_and_license","blocked_pending_design_review","blocked_pending_publisher_license"].includes(entry.status)));
  assert.ok(dashboard.includes("Katalog Sesi Tambahan (Sesi 5–12)"));
  assert.ok(dashboard.includes("Status sesi: nonaktif"));
  assert.ok(dashboard.includes("Sesi tambahan ini menunggu verifikasi"));
  assert.ok(dashboard.includes('card.dataset.launchable = "false"'));
});

test("K1 and K2 are available with independent protections while unrelated clinical and third-party tools remain blocked", () => {
  assert.ok(appSource.includes("function showQuestionnairesDisabled()"));
  assert.ok(appSource.includes('state.questionnaireLink.sessionKey !== "sesi4"'));
  assert.ok(appSource.includes("available_exploratory"));
  assert.ok(workerSource.includes("Seluruh kuisioner sedang dinonaktifkan untuk penggantian"));
  assert.ok(workerSource.includes('instrument !== "K1" && instrument !== "K2"'));
  assert.ok(workerSource.includes("Alur asesmen klinis dua sesi masih menunggu verifikasi kesiapan operasional dan keselamatan"));
  assert.ok(hivWorkerSource.includes("K1_SAFETY_PROTOCOL_REQUIRED"));
  assert.ok(hivWorkerSource.includes("K1_SAFETY_PROTOCOL_VERSION"));
  assert.ok(hivWorkerSource.includes("notifyCounselorOfEvent"));
  assert.ok(readme.includes("K1 dan K2 dapat digunakan melalui tautan khusus"));
  assert.ok(readme.includes("K1 hanya dapat diterbitkan setelah konselor mencentang konfirmasi"));
  assert.ok(!readme.includes("K1 — ODHIV tetap ditahan"));
  assert.ok(!readme.includes("Mengizinkan klien lanjut ke **Sesi 1–4**"));
});

test("K1 and K2 authorship declaration remains distinct from psychometric validation", () => {
  assert.ok(policy.includes("seluruh butir dan rubrik skoring K1/K2 disusun sendiri dari awal"));
  assert.ok(policy.includes("bukan bukti validitas, reliabilitas, kelayakan klinis"));
  assert.ok(policy.includes("K1 harus diisi hanya ketika petugas yang ditunjuk benar-benar tersedia"));
  assert.ok(policy.includes("notifikasi otomatis tidak boleh dianggap sebagai asesmen"));
});
