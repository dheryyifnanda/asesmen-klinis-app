const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("app.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");
const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");
const psychTools = fs.readFileSync("psych-tools-workflow.js", "utf8");
const source = fs.readFileSync("session18-self-protection-instruments.js", "utf8");
const docs = fs.readFileSync("docs/SESI18-PERTAHANAN-DIRI.md", "utf8");

const ids = ["S18-DMA-01","S18-CSA-02","S18-PRA-03","S18-AA-04","S18-PBA-05","S18-ISPA-06","S18-CRA-07"];
const lengths = [25,25,25,25,25,30,25];

const sandbox = {
  window: { InstrumentScoring: { validateAnswers(id, answers) {
    const expected = lengths[ids.indexOf(id)];
    return Array.isArray(answers) && answers.length === expected &&
      answers.every(v => Number.isInteger(v) && v >= 1 && v <= 5)
      ? {ok:true} : {ok:false,message:"Jawaban tidak lengkap atau di luar rentang."};
  }}}
};
vm.runInNewContext(
  fs.readFileSync("instruments.js","utf8") + "\n" +
  fs.readFileSync("communication-instruments.js","utf8") + "\n" +
  fs.readFileSync("cognitive-instruments.js","utf8") + "\n" +
  fs.readFileSync("session16-personality-instruments.js","utf8") + "\n" +
  fs.readFileSync("session17-soft-skills-instruments.js","utf8") + "\n" +
  source + "\nglobalThis.__catalog=INSTRUMENTS; globalThis.__s18=window.PsychologySession18Catalog;",
  sandbox
);

test("Sesi 18 registers seven original instruments and exactly 180 unique items", () => {
  const catalog = sandbox.__catalog;
  assert.deepEqual(Array.from(sandbox.__s18.instrumentIds), ids);
  assert.equal(sandbox.__s18.itemCount, 180);
  assert.equal(sandbox.__s18.dimensionCount, 36);
  const allItems = [];
  ids.forEach((id, index) => {
    const instrument = catalog[id];
    assert.ok(instrument, id + " registered");
    assert.equal(instrument.items.length, lengths[index]);
    assert.equal(instrument.dimensions.length, index === 5 ? 6 : 5);
    assert.equal(instrument.standardized, false);
    assert.equal(instrument.diagnosticUse, false);
    assert.equal(typeof instrument.score, "function");
    allItems.push(...instrument.items);
  });
  assert.equal(allItems.length, 180);
  assert.equal(new Set(allItems).size, 180, "items must be unique within Sesi 18");
});

test("Sesi 18 scoring is domain-based, descriptive, and never creates a composite total", () => {
  ids.forEach((id, index) => {
    const result = sandbox.__catalog[id].score(Array(lengths[index]).fill(3));
    assert.equal(result.scoringStatus, "scored");
    assert.equal(result.total, null);
    assert.equal(result.domains.length, index === 5 ? 6 : 5);
    assert.ok(result.display.includes("/25"));
    assert.match(result.interpretationNote, /belum divalidasi/i);
    assert.match(result.level, /tanpa norma, cut-off, atau diagnosis/i);
  });
  const incomplete = sandbox.__catalog[ids[0]].score(Array(24).fill(3));
  assert.equal(incomplete.scoringStatus, "incomplete");
  assert.equal(incomplete.total, null);
});

test("browser catalog, worker allow-list/schema, and signed-link UI register Sesi 18", () => {
  assert.match(app, /sesi18:\{key:"sesi18",label:"Sesi 18"/);
  assert.match(app, /SESSION_KEYS\.length !== 18/);
  assert.match(app, /Sesi 1–18/);
  assert.match(worker, /const QUESTIONNAIRE_SESSION_KEYS = Object\.freeze\(\[[^\]]*"sesi18"\]\)/);
  ids.forEach((id, index) => {
    assert.ok(worker.includes('"' + id + '": { length:' + lengths[index] + ', min:1, max:5 }'), id + " server schema");
  });
  assert.match(psychTools, /sesi(?:[1-9]|1[0-8])/);
  assert.match(psychTools, /18 sesi kuesioner/);
  assert.match(html, /session18-self-protection-instruments\.js/);
  assert.match(sw, /session18-self-protection-instruments\.js/);
});

test("Sesi 1–17 remain registered and Sesi 18 does not include third-party test items", () => {
  for (let i=1;i<=17;i++) assert.ok(app.includes("sesi"+i+":{key:\"sesi"+i+"\""), "existing session "+i);
  assert.match(docs, /tidak disertakan butirnya/);
  assert.match(docs, /memerlukan pemeriksaan hak penggunaan dan izin/);
  assert.match(docs, /Konselor memegang kewenangan interpretasi/);
  assert.match(workflow, /session18-self-protection-instruments\.js/);
  assert.match(workflow, /Sesi 1–18/);
});
