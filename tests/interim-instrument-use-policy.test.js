const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const policy = fs.readFileSync("docs/INTERIM-INSTRUMENT-USE-POLICY.md", "utf8");
const dashboard = fs.readFileSync("clinical-assessment-dashboard.js", "utf8");
const catalogSource = fs.readFileSync("additional-assessment-catalog.js", "utf8");
const appSource = fs.readFileSync("app.js", "utf8");
const workerSource = fs.readFileSync("worker.js", "utf8");
const readme = fs.readFileSync("README.md", "utf8");

test("interim policy does not activate an instrument without complete rights and validation evidence", () => {
  assert.match(policy, /belum ada instrumen tambahan .*siap diaktifkan/i);
  assert.match(policy, /MSPSS 12 butir[\s\S]*Bersyarat — belum aktif/);
  assert.match(policy, /CDC-Kaiser ACE[\s\S]*Bersyarat — belum aktif/);
  assert.match(policy, /C-SSRS[\s\S]*Menunggu verifikasi — nonaktif/);
  assert.match(policy, /WHODAS 2\.0[\s\S]*Menunggu lisensi\/konfirmasi — nonaktif/);
  assert.match(policy, /Sesi 1–4 masih tercantum dalam skema\/kode lama, tetapi pengisian kuesioner klien saat ini juga dinonaktifkan secara global/);
  assert.match(policy, /Sesi 5–12 dan katalog legacy tetap nonaktif/);
  assert.match(policy, /Penonaktifan menyeluruh sampai persetujuan/);
  assert.match(policy, /Keberadaan kode, skema, skoring, hasil lama, atau consent form terdahulu bukan persetujuan/);
});

test("additional catalog remains fail-closed and UI explains the temporary-use policy", () => {
  const window = {};
  vm.runInNewContext(catalogSource, { window });
  const catalog = window.ADDITIONAL_SESSION_CATALOG;
  assert.equal(catalog.length, 9);
  assert.ok(catalog.every(entry => entry.enabled === false));
  assert.ok(catalog.every(entry => ["pending_validation_and_license","blocked_pending_design_review","blocked_pending_publisher_license"].includes(entry.status)));
  assert.match(dashboard, /Katalog Sesi Tambahan \(Sesi 5–12\)/);
  assert.match(dashboard, /tidak ada instrumen tambahan yang diaktifkan hanya berdasarkan klaim gratis atau nonkomersial/);
  assert.match(dashboard, /semuanya tetap nonaktif sampai seluruh bukti dan persetujuan yang diperlukan tercatat/);
  assert.match(dashboard, /card\.dataset\.launchable = "false"/);
});

test("documentation matches the globally paused client questionnaire flow", () => {
  assert.match(appSource, /function showQuestionnairesDisabled\(\)/);
  assert.match(appSource, /showQuestionnairesDisabled\(\);/);
  assert.match(workerSource, /Seluruh kuisioner sedang dinonaktifkan untuk penggantian/);
  assert.match(workerSource, /Pengisian kuisioner klien sedang dinonaktifkan untuk penggantian/);
  assert.match(readme, /seluruh alur pengisian kuesioner klien sedang dijeda/);
  assert.match(readme, /Rancangan Pembagian 4 Sesi Kuesioner \(pengisian saat ini dijeda\)/);
  assert.match(readme, /mengembalikan HTTP 410/);
  assert.doesNotMatch(readme, /Mengizinkan klien lanjut ke \*\*Sesi 1–4\*\*/);
  assert.doesNotMatch(readme, /Mengizinkan klien lanjut ke ?\*\*Sesi 1–4\*\*/);
});


test("K1 and K2 authorship declaration is recorded separately from validation and launch readiness", () => {
  assert.match(policy, /pada 11 Desember 2026[\s\S]*seluruh butir pertanyaan dan rubrik skoring K1 serta K2 disusun sendiri dari awal/i);
  assert.match(policy, /tidak mengadaptasi instrumen pihak lain/i);
  assert.match(policy, /Status ini \\*\\*tidak\\*\\* membuktikan validitas, reliabilitas, kelayakan klinis, atau kesiapan operasional/i);
  assert.match(policy, /Ini bukan lagi penahanan karena izin instrumen pihak ketiga/i);
  assert.match(policy, /protokol tindak lanjut manusia untuk q19e positif/i);
});
