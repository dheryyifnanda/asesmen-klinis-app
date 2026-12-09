const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const coreSource = fs.readFileSync("hiv-psychosocial-core.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(coreSource, sandbox);
const core = sandbox.window.HivPsychosocial;

function completeK1(overrides = {}) {
  return Object.assign({
    q01: "positif",
    q02: "lebih_3_tahun",
    q03: ["lsl"],
    q04: "rutin",
    q05: "0",
    q06: ["tidak_ada"],
    q07: "tersupresi",
    q08: "tidak_aktif",
    q09: "selalu",
    q10: "tidak_relevan",
    q11: "tidak",
    q12: 4,
    q13: 4,
    q14: 4,
    q15: 4,
    q16: 4,
    q17: 1,
    q18: ["menerima"],
    q19: { q19a: 0, q19b: 0, q19c: 0, q19d: 0, q19e: 0 },
    q20: "menerima",
    q21: ["keluarga"]
  }, overrides);
}

test("K1 contains 21 questionnaire pages and treats q19a-e as one grouped item", () => {
  assert.equal(core.QUESTIONS.K1.length, 21);
  assert.equal(core.QUESTIONS.K1[17].id, "q18");
  assert.equal(core.QUESTIONS.K1[18].id, "q19");
  assert.deepEqual(Array.from(core.QUESTIONS.K1[18].rows, row => row[0]), ["q19a","q19b","q19c","q19d","q19e"]);
  assert.equal(core.QUESTIONS.K1[20].id, "q21");
});

test("K2 contains 24 statements divided into four six-item dimensions", () => {
  assert.equal(core.QUESTIONS.K2.length, 24);
  assert.equal(
    core.QUESTIONS.K2.filter(item => item.reverse).map(item => item.no).join(","),
    "2,4,6,8,10,12,14,16,18,20,22,24"
  );
  assert.deepEqual(
    core.QUESTIONS.K2.filter(item => item.section === "Pengetahuan Dasar HIV").length,
    6
  );
  assert.deepEqual(
    core.QUESTIONS.K2.filter(item => item.section === "Literasi Pengobatan ARV").length,
    6
  );
  assert.deepEqual(
    core.QUESTIONS.K2.filter(item => item.section === "Stigma Sosial terhadap ODHIV").length,
    6
  );
  assert.deepEqual(
    core.QUESTIONS.K2.filter(item => item.section === "Sikap terhadap Komunitas LGBTQ+").length,
    6
  );
});

test("K1 applies q17 reverse scoring, ARV mapping, sexual protection and q19 distress scoring", () => {
  const score = core.score("K1", completeK1());
  assert.equal(score.answeredCount, 21);
  assert.equal(score.complete, true);
  assert.equal(score.dimensions[0].score, 9);
  assert.equal(score.dimensions[1].score, 3);
  assert.equal(score.dimensions[2].score, 24);
  assert.equal(score.dimensions[3].score, 0);
  assert.equal(score.total.score, 18);
  assert.equal(score.flags.length, 0);
});

test("K1 q19e positive response sets a safety flag even when the q19 group is incomplete", () => {
  const answers = completeK1({ q19: { q19e: 2 } });
  const score = core.score("K1", answers);
  assert.equal(score.dimensions[3].score, null);
  assert.equal(score.total.score, null);
  assert.equal(score.safetyStatus, "perlu_tinjauan_langsung");
  assert.equal(score.flags[0].id, "suicide_risk_protocol");
  assert.equal(score.flags[0].severity, "CRITICAL");
  const report = core.buildSections("K1", answers, "CLI-TEST", score);
  assert.match(report.rencanaTindakLanjut, /PRIORITAS KESELAMATAN/);
  assert.match(report.rencanaTindakLanjut, /bukan diagnosis/);
});

test("K1 raises ARV and untreated STI flags from their respective responses", () => {
  const score = core.score("K1", completeK1({
    q04: "putus_obat",
    q11: "belum_diperiksa",
    q19: { q19a: 0, q19b: 0, q19c: 0, q19d: 0, q19e: 0 }
  }));
  assert.equal(
    score.flags.map(flag => flag.id).join(","),
    "arv_pdp_referral,sti_medical_consult"
  );
});

test("K2 reverses every even-numbered item and applies the 24-96 total bands", () => {
  const favorableAnswers = {};
  for (let n = 1; n <= 24; n++) favorableAnswers["k2_" + String(n).padStart(2,"0")] = n % 2 ? 4 : 1;
  const favorable = core.score("K2", favorableAnswers);
  assert.equal(favorable.answeredCount, 24);
  assert.equal(favorable.complete, true);
  assert.deepEqual(Array.from(favorable.dimensions, d => d.score), [24,24,24,24]);
  assert.equal(favorable.total.score, 96);
  assert.match(favorable.total.category, /tinggi/i);

  const rawAgree = {};
  for (let n = 1; n <= 24; n++) rawAgree["k2_" + String(n).padStart(2,"0")] = 4;
  const reversed = core.score("K2", rawAgree);
  assert.deepEqual(Array.from(reversed.dimensions, d => d.score), [15,15,15,15]);
  assert.equal(reversed.total.score, 60);
  assert.equal(reversed.total.category, "Sedang");
});

test("incomplete K1 and K2 domains stay unscored instead of treating missing answers as negative", () => {
  const k1 = core.score("K1", { q19: { q19e: 0 } });
  assert.equal(k1.answeredCount, 1);
  assert.equal(k1.dimensions[2].score, null);
  assert.equal(k1.dimensions[3].score, null);
  assert.equal(k1.total.score, null);
  assert.equal(k1.safetyStatus, "tidak_ada_pemicu_dari_item_ini");

  const k2 = core.score("K2", { k2_01: 4, k2_02: 1 });
  assert.equal(k2.answeredCount, 2);
  assert.equal(k2.dimensions[0].score, null);
  assert.equal(k2.total.score, null);
});

test("both instruments build the seven independently editable report sections including SOAP", () => {
  const required = [
    "hasilSkoring",
    "interpretasiNorma",
    "validitasProtokol",
    "validitasSilang",
    "formulasiKasus",
    "rencanaTindakLanjut",
    "observasiSOAP"
  ];
  for (const instrument of ["K1","K2"]) {
    const report = core.buildSections(instrument, {}, "CLI-TEST");
    assert.deepEqual(Object.keys(report), required);
    assert.ok(required.every(key => typeof report[key] === "string" && report[key].length > 0));
  }
});


test("K1 report generates response-linked intervention guidance and an honest SOAP draft", () => {
  const answers = completeK1({
    q04: "putus_obat",
    q11: "belum_diperiksa",
    q12: 4, q13: 4, q14: 4, q15: 4, q16: 4, q17: 1,
    q19: { q19a: 3, q19b: 2, q19c: 2, q19d: 2, q19e: 1 },
    q20: "sulit_menerima",
    q21: ["tidak_ada"]
  });
  const scoring = core.score("K1", answers);
  const report = core.buildSections("K1", answers, "CLI-TEST", scoring);
  assert.match(report.hasilSkoring, /Skor total/);
  assert.match(report.rencanaTindakLanjut, /PRIORITAS KESELAMATAN/);
  assert.match(report.rencanaTindakLanjut, /layanan PDP/);
  assert.match(report.rencanaTindakLanjut, /konsultasi medis/);
  assert.match(report.rencanaTindakLanjut, /sumber dukungan yang aman/);
  assert.match(report.observasiSOAP, /S — SUBJEKTIF/);
  assert.match(report.observasiSOAP, /O — OBJEKTIF/);
  assert.match(report.observasiSOAP, /Belum tersedia dari kuesioner mandiri/);
  assert.match(report.observasiSOAP, /A — ASESMEN/);
  assert.match(report.observasiSOAP, /P — RENCANA/);
});

test("K2 report gives dimension-specific psychoeducation without calling it a clinical diagnosis", () => {
  const answers = {};
  for (let n = 1; n <= 24; n++) {
    const favorable = n <= 6 ? (n % 2 ? 1 : 4) : (n % 2 ? 4 : 1);
    answers["k2_" + String(n).padStart(2, "0")] = favorable;
  }
  const report = core.buildSections("K2", answers, "CLI-TEST");
  assert.match(report.rencanaTindakLanjut, /Pengetahuan Dasar HIV/);
  assert.match(report.rencanaTindakLanjut, /edukasi dasar/);
  assert.match(report.observasiSOAP, /A — ANALISIS DESKRIPTIF/);
  assert.match(report.observasiSOAP, /bukan karakteristik tetap, diagnosis/);
  assert.match(report.observasiSOAP, /O — OBJEKTIF/);
});

test("client page has consent, one-question navigation, partial saves and automatic K2 psychoeducation", () => {
  const page = fs.readFileSync("hiv-assessment.html", "utf8");
  const client = fs.readFileSync("hiv-psychosocial-client.js", "utf8");
  assert.match(page, /id="consent-panel"/);
  assert.match(page, /id="quiz-panel"/);
  assert.match(page, /id="k2-psychoeducation"/);
  assert.match(page, /hiv-psychosocial-core\.js/);
  assert.match(client, /function renderCurrentQuestion\(\)/);
  assert.match(client, /async function saveDraft\(completed\)/);
  assert.match(client, /saveAndExit/);
  assert.match(client, /Pertanyaan yang dilewati akan tetap kosong/);
  assert.equal((client.match(/\$\("k2-psychoeducation"\)\.hidden=instrument!=="K2"/g) || []).length, 2);
});

test("new API routes are independent from retired questionnaire APIs and retain client data cleanup", () => {
  const worker = fs.readFileSync("worker.js", "utf8");
  const moduleSource = fs.readFileSync("hiv-psychosocial-worker.js", "utf8");
  const dashboard = fs.readFileSync("hiv-psychosocial-dashboard.js", "utf8");
  assert.match(worker, /createHivPsychosocialApi/);
  assert.match(worker, /"\/api\/hiv-psychosocial\/link"/);
  assert.match(worker, /"\/api\/hiv-psychosocial\/claim"/);
  assert.match(worker, /"\/api\/hiv-psychosocial\/results"/);
  assert.match(worker, /"\/api\/hiv-psychosocial\/review"/);
  assert.match(worker, /hivPsychosocialApi\.deleteClientRecords\(clientId,env\)/);
  assert.match(moduleSource, /callClientAccessLock/);
  assert.match(moduleSource, /accessTokenHash/);
  assert.match(moduleSource, /hiv-psychosocial-link:/);
  assert.match(moduleSource, /function recordKey\(inv\)/);
  assert.match(moduleSource, /record\.reportStatus==="final"/);
  assert.match(dashboard, /\/api\/hiv-psychosocial\/link/);
  assert.match(dashboard, /renderReportEditor/);
  assert.match(dashboard, /checkedSafetyIds/);
  assert.match(dashboard, /Cetak \/ Simpan PDF/);
  assert.match(dashboard, /Observasi Lanjutan sesuai SOAP/);
  assert.match(moduleSource, /observasiSOAP/);
  assert.match(moduleSource, /Struktur tujuh bagian laporan tidak valid/);
});

test("K2 community invitation displays a local QR bound to the selected client without auto-copying the URL", () => {
  const index = fs.readFileSync("index.html", "utf8");
  const dashboard = fs.readFileSync("hiv-psychosocial-dashboard.js", "utf8");
  const serviceWorker = fs.readFileSync("sw.js", "utf8");
  const qrSource = fs.readFileSync("qrcodejs.js", "utf8");
  const license = fs.readFileSync("qrcodejs-LICENSE.txt", "utf8");

  assert.ok(index.includes('qrcodejs.js?v=20261209-local-k2-qr-v1'));
  assert.ok(index.indexOf("qrcodejs.js") < index.indexOf("hiv-psychosocial-dashboard.js"));
  assert.doesNotMatch(index, /cdnjs\.cloudflare\.com\/ajax\/libs\/qrcodejs/);
  assert.match(dashboard, /cfg\.instrument==="K2"\?"Buat Tautan K2"/);
  assert.match(dashboard, /link\.searchParams\.set\("client",data\.clientId\)/);
  assert.match(dashboard, /link\.searchParams\.set\("instrument",data\.instrument\)/);
  assert.match(dashboard, /renderK2Qr\(qrUi,link\.toString\(\),clientId,data\.expiresAt\)/);
  assert.match(dashboard, /new window\.QRCode/);
  assert.match(dashboard, /if\(cfg\.instrument==="K2"\)input\.hidden=true/);
  assert.match(dashboard, /if\(cfg\.instrument==="K2"\)copy\.hidden=true/);
  const k2Flow = dashboard.split('if(cfg.instrument==="K2"){')[1].split('}else{')[0];
  assert.doesNotMatch(k2Flow, /navigator\.clipboard/);
  assert.match(serviceWorker, /"\/qrcodejs\.js"/);
  assert.match(qrSource, /Licensed under the MIT license/);
  assert.match(license, /The MIT License/);
});

test("main menu loads the new dashboard while the Jurnaling Klien workflow remains present", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const dashboardUi = fs.readFileSync("dashboard-ui.js", "utf8");
  const journal = fs.readFileSync("client-journaling.js", "utf8");
  const serviceWorker = fs.readFileSync("sw.js", "utf8");
  assert.match(html, /hiv-psychosocial-core\.js/);
  assert.match(html, /hiv-psychosocial-dashboard\.js/);
  assert.match(dashboardUi, /hiv-psychosocial-results/);
  assert.match(dashboardUi, /Hasil Asesmen Klinis &amp; Psikososial HIV/);
  assert.match(journal, /window\.ClientJournaling=/);
  assert.match(serviceWorker, /hiv-assessment\.html/);
});
