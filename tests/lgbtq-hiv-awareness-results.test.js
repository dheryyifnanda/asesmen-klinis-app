const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("lgbtq-hiv-awareness-hub.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox);
const hub = sandbox.window.LgbtqHivAwarenessHub;

test("LGBTQ/HIV scoring reverses unfavorable items and returns three domains", () => {
  const score = hub.scoreResearch(Array(30).fill(4));
  assert.equal(score.answeredCount, 30);
  assert.equal(score.complete, true);
  assert.equal(score.totalScore, 84);
  assert.equal(score.secII.score, 31);
  assert.equal(score.secIII.score, 25);
  assert.equal(score.secIV.score, 28);
});

test("counselor note is score-derived, descriptive, and does not claim to be AI", () => {
  const answers = Array(30).fill(4);
  // Set all responses in the HIV/IMS knowledge domain to the lowest response.
  answers.splice(0, 10, ...Array(10).fill(1));
  const score = hub.scoreResearch(answers);
  const note = hub.buildCounselorNote(score);
  assert.match(note, /Catatan otomatis berbasis skoring lokal \(bukan keluaran AI\)/);
  assert.match(note, /Pemahaman HIV & IMS/);
  assert.match(note, /Area dengan persentase skor relatif paling rendah: Pemahaman HIV & IMS/);
  assert.match(note, /bukan sebagai kelemahan atau karakteristik tetap klien/);
});

test("incomplete answers produce no domain conclusion or priority ranking", () => {
  const score = hub.scoreResearch([4, 4, null, ...Array(27).fill(null)]);
  const note = hub.buildCounselorNote(score);
  assert.equal(score.complete, false);
  assert.match(note, /Pengisian belum lengkap/);
  assert.match(note, /Jangan menyimpulkan profil domain dari data parsial/);
  assert.doesNotMatch(note, /Area dengan persentase skor relatif paling rendah/);
});

test("results UI has the three requested client-facing sections", () => {
  const results = source.slice(source.indexOf("function resultsHtml(){"), source.indexOf("function reportText(){"));
  assert.match(results, /1\. Identitas Klien/);
  assert.match(results, /2\. Jawaban dan Skoring Klien/);
  assert.match(results, /3\. Hasil Akhir Sementara dan Observasi Lanjutan/);
  assert.match(results, /affirmative-counselor-conclusion/);
  assert.match(results, /dapat diedit konselor/);
  assert.match(source, /getAffirmativeData/);
  assert.match(results, /scoreAffirmativeQuestionnaire/);
  assert.match(results, /scoreResearch/);
});

test("the LGBTQ+ questionnaire menu opens the real scored questionnaire and saves it to the client record", () => {
  assert.match(source, /renderClientAffirmativePanelHtml/);
  assert.match(source, /cfg\.onAffirmativeSave/);
  assert.match(source, /scoreAffirmativeQuestionnaire/);
});

test("questionnaire menu contains only the two forms and keeps results separate", () => {
  const menu = source.slice(source.indexOf("function menuHtml(){"), source.indexOf("function shell(){"));
  assert.match(menu, /data-open-tab="affirmative"/);
  assert.match(menu, /data-open-tab="research"/);
  assert.doesNotMatch(menu, /data-open-tab="results"/);
  assert.doesNotMatch(menu, /data-link-slot="affirmative"|data-link-slot="research"/);
  assert.match(source, /cfg\.resultsOnly===true\?resultsHtml\(\)/);
  assert.match(source, /state.activeTab==="affirmative"/);
  assert.match(source, /state.activeTab==="research"/);
});

test("research consent step preserves answers until an explicit refusal", () => {
  assert.match(source, /if\(state\.research\.consent==="tidak"\)/);
  assert.doesNotMatch(source, /if\(state\.research\.consent!=="ya"\)\{state\.research\.answers=Array\(30\)\.fill\(null\)/);
});

test("client questionnaire UI does not add a duplicate special-menu title", () => {
  assert.doesNotMatch(source, /Menu khusus|Kuisioner khusus/);
});


test("research questionnaire discloses that responses are linked to an identified client record, not anonymous", () => {
  assert.match(source, /Bagian I — Data Demografis Umum/);
  assert.match(source, /rekaman ID klien pada aplikasi, sehingga pengisian tidak anonim/);
  assert.match(source, /Jawaban dan data demografis terhubung dengan rekaman ID klien di aplikasi/);
  assert.doesNotMatch(source, /Bagian I — Demografis anonim/);
});

test("research-specific privacy notice is shown before the research client proceeds", () => {
  const app = fs.readFileSync("app.js", "utf8");
  const html = fs.readFileSync("index.html", "utf8");
  assert.match(html, /id="research-privacy-notice" class="hidden/);
  assert.ok(app.includes('researchPrivacyNotice.classList.remove("hidden")'));
  assert.match(app, /jawaban dan data demografis penelitian disimpan pada rekaman ID klien/);
});

test("two additional questionnaires have independent counselor permission controls", () => {
  const app = fs.readFileSync("app.js", "utf8");
  const worker = fs.readFileSync("worker.js", "utf8");
  const html = fs.readFileSync("index.html", "utf8");
  assert.match(html, /id="btn-allow-q-lgbtq"/);
  assert.match(html, /id="btn-allow-q-research"/);
  assert.match(app, /toggleQuestionnairePermission\("lgbtqHivAwareness"\)/);
  assert.match(app, /toggleQuestionnairePermission\("hivResearch"\)/);
  assert.match(worker, /async function handleAllowQuestionnaire/);
  assert.match(worker, /record\.allowedQuestionnaires\[questionnaireKey\] = enabled/);
});
test("questionnaire links use separate opaque codes and only research links generate a barcode", () => {
  const app = fs.readFileSync("app.js", "utf8");
  const worker = fs.readFileSync("worker.js", "utf8");
  const html = fs.readFileSync("index.html", "utf8");
  assert.match(app, /incomingParams\.get\("q"\)/);
  assert.match(app, /url\.searchParams\.set\("q", data\.code\)/);
  assert.match(app, /createAndCopyQuestionnaireLink\("research", true\)/);
  assert.match(app, /if \(type === "research"\)/);
  assert.match(worker, /handleCreateQuestionnaireLink/);
  assert.match(worker, /handleResolveQuestionnaireLink/);
  assert.match(html, /id="client-research-qr" class="hidden/);
  assert.doesNotMatch(app, /renderQuestionnaireQr\("lgbtq-client-qr"/);
});
test("client access is checked before opening and saving sensitive questionnaires", () => {
  const app = fs.readFileSync("app.js", "utf8");
  const worker = fs.readFileSync("worker.js", "utf8");
  assert.match(app, /allowedQuestionnaires\.hivResearch === true/);
  assert.match(app, /allowedQuestionnaires\.lgbtqHivAwareness === true/);
  assert.match(worker, /Kuesioner Penelitian HIV, IMS, dan Sikap Sosial belum diizinkan/);
  assert.match(worker, /Kuesioner LGBTQ\+ dan HIV Awareness belum diizinkan/);
});
test("LGBTQ/HIV questionnaire card is removed from Alat Test Psikologi and results are separate", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /nodes:\[sessionTools,journalPanel\]/);
  assert.match(dashboard, /affirmativeTools\.hidden = true/);
  assert.match(dashboard, /clinician-lgbtq-results-content/);
  assert.match(dashboard, /resultsOnly:true/);
  assert.match(dashboard, /Hasil Asesmen Klaster Penelitian HIV, IMS &amp; Sikap Sosial/);
  assert.match(source, /data-open-tab="affirmative"/);
  assert.match(source, /data-open-tab="research"/);
  assert.doesNotMatch(source, /data-link-slot="affirmative"|data-link-slot="research"/);
});
