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

test("special results UI contains only client ID, scoring, and counselor note sections", () => {
  const results = source.slice(source.indexOf("function resultsHtml(){"), source.indexOf("function reportText(){"));
  assert.match(results, /ID Klien/);
  assert.match(results, /Hasil Skoring/);
  assert.match(results, /Catatan untuk Konselor/);
  assert.doesNotMatch(results, /affirmative-ai-consent|btn-affirmative-ai-analysis|Lembar edukasi|Ringkasan eksplorasi/);
  assert.match(source, /clientId=String\(cfg\.clientId\|\|""\)\.trim\(\)/);
});

test("research consent step preserves answers until an explicit refusal", () => {
  assert.match(source, /if\(state\.research\.consent==="tidak"\)/);
  assert.doesNotMatch(source, /if\(state\.research\.consent!=="ya"\)\{state\.research\.answers=Array\(30\)\.fill\(null\)/);
});

test("client questionnaire UI does not add a duplicate special-menu title", () => {
  assert.doesNotMatch(source, /Menu khusus|Kuisioner khusus/);
  assert.doesNotMatch(source, /Kuisioner LGBTQ\+ dan HIV Awareness/);
});
