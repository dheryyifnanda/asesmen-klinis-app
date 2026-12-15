const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("app.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");

function between(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, "Missing start marker: " + startMarker);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, "Missing end marker: " + endMarker);
  return source.slice(start, end);
}

const instrumentSandbox = { window: {} };
vm.runInNewContext(
  fs.readFileSync("instruments.js", "utf8") + "\n" +
  fs.readFileSync("communication-instruments.js", "utf8") + "\n" +
  fs.readFileSync("cognitive-instruments.js", "utf8") + "\n" +
  fs.readFileSync("session16-personality-instruments.js", "utf8") + "\n" +
  fs.readFileSync("mbti-instrument.js", "utf8") +
  "\nglobalThis.__catalog = INSTRUMENTS; globalThis.__cognitive = window.PsychologyCognitiveCatalog;",
  instrumentSandbox
);
const catalog = instrumentSandbox.__catalog;
const cognitive = instrumentSandbox.__cognitive;

const configSource = between(app, "const SESSION_CONFIG = {", "\n};") +
  "\n};\nglobalThis.__config = SESSION_CONFIG;";
const configSandbox = {};
vm.runInNewContext(configSource, configSandbox);
const config = configSandbox.__config;

const genericSandbox = { window: {} };
vm.runInNewContext(fs.readFileSync("personality-assessments.js", "utf8"), genericSandbox);
const genericCatalog = genericSandbox.window.PERSONALITY_ASSESSMENTS;
const genericScore = genericSandbox.window.scorePersonalityAssessment;
const exploratoryConfigSource = between(worker, "const PERSONALITY_EXPLORATORY_CONFIGS = Object.freeze({", "\n});") + "\n});\nglobalThis.__configs = PERSONALITY_EXPLORATORY_CONFIGS;";
  "\\n});\\nglobalThis.__configs = PERSONALITY_EXPLORATORY_CONFIGS;";
const exploratoryConfigSandbox = {};
vm.runInNewContext(exploratoryConfigSource, exploratoryConfigSandbox);
const exploratoryConfigs = exploratoryConfigSandbox.__configs;
const genericClient = fs.readFileSync("personality-assessment-client.js", "utf8");
const genericHtml = fs.readFileSync("personality-assessment.html", "utf8");
const personalityPage = fs.readFileSync("personality.html", "utf8");
const serviceWorker = fs.readFileSync("sw-v11.js", "utf8");
const workflow = fs.readFileSync("psych-tools-workflow.js", "utf8");
const mbtiClient = fs.readFileSync("personality-client.js", "utf8");

const validationStart = worker.indexOf("  const schemas = {", worker.indexOf("function validateSessionSubmission"));
assert.notEqual(validationStart, -1, "Worker session schema is required");
const validationEnd = worker.indexOf("\n  };", validationStart);
assert.notEqual(validationEnd, -1, "Worker session schema closing brace is required");
const schemaSource = worker.slice(validationStart, validationEnd + 5)
  .replace("const schemas =", "globalThis.__schemas =");
const schemaSandbox = {};
vm.runInNewContext(schemaSource, schemaSandbox);
const workerSchemas = schemaSandbox.__schemas;

const expectedIds = [
  "KOG-MK-01", "KOG-PS-02", "KOG-KI-03", "KOG-FK-04", "KOG-PP-05",
  "KOG-PPN-06", "KOG-PL-07", "KOG-PM-08", "KOG-MT-09", "KOG-BK-10",
  "KOG-PA-11", "KOG-DK-12", "KOG-RK-13", "KOG-PK-14", "KOG-PR-15"
];
const personalityIds = ["PREF-KEPRIBADIAN-32","IPIP-BIG5-50-ID","EKSPLORASI-ENAM-DIMENSI-36","EKSPLORASI-KEKUATAN-KARAKTER-24"];

test("Sesi 16 exposes the 15 cognitive instruments and four personality instruments without standalone MBTI", () => {
  assert.deepEqual(Array.from(config.sesi16.instruments), expectedIds.concat(personalityIds));
  assert.equal(cognitive.sessionKey, "sesi16");
  assert.equal(cognitive.instrumentIds.length, 15);
  assert.equal(cognitive.itemCount, 300);
  assert.equal(cognitive.dimensionCount, 60);
  assert.equal(cognitive.standardized, false);
  assert.equal(cognitive.diagnosticUse, false);
});

test("MBTI-40-ID has 40 forced-choice items and deterministic four-dimension scoring", () => {
  const instrument = catalog["MBTI-40-ID"];
  assert.ok(instrument);
  assert.equal(instrument.items.length, 40);
  assert.equal(instrument.items[38], "39. Saat sebuah proyek sudah berjalan, Anda lebih suka:\nA. Mengarahkannya menuju penyelesaian yang rapi dan terukur.\nB. Tetap mengamati kemungkinan perbaikan atau arah baru di tengah jalan.");
  const tieAnswers = Array(40).fill(1);
  for (let i = 0; i < 5; i += 1) tieAnswers[i] = 2;
  const tieResult = instrument.score(tieAnswers);
  assert.equal(tieResult.dimensions[0].tied, true);
  assert.equal(tieResult.dimensions[0].tieItemNumber, 1);
  assert.equal(tieResult.requiresCounselorReview, true);
  assert.equal(tieResult.provisional, true);
  assert.match(tieResult.dimensions[0].tieRule, /butir nomor 1/);
  const saveStart = worker.indexOf("async function handleSavePersonalitySubmission");
  const saveEnd = worker.indexOf("\nasync function handleGetPersonalitySubmissions", saveStart);
  assert.match(worker.slice(saveStart, saveEnd), /readJson\(request, 160000\)/);
  assert.match(mbtiClient, /Kode 4 huruf masih sementara karena ada skor seri/);
  assert.deepEqual(Array.from(instrument.scale, option => option.value), [1, 2]);
  assert.equal(instrument.session16, false);
  assert.equal(instrument.standaloneModule, true);
  assert.equal(config.sesi16.instruments.includes("MBTI-40-ID"), false);
  const allA = instrument.score(Array(40).fill(1));
  const allB = instrument.score(Array(40).fill(2));
  assert.equal(allA.code, "ESTJ");
  assert.equal(allB.code, "INFP");
  assert.equal(allA.totalAnswered, 40);
  assert.equal(allA.dimensions.length, 4);
  assert.equal(Object.keys(instrument.profiles).length, 16);
  assert.equal(instrument.score(Array(39).fill(1)), null);
  assert.match(allA.interpretationNote, /bukan diagnosis/);
});

test("each cognitive instrument has 20 original items, four five-item dimensions, and matching server schema", () => {
  assert.deepEqual(Object.keys(workerSchemas.sesi16).sort(), expectedIds.concat(personalityIds).sort());
  const allItems = [];
  for (const id of expectedIds) {
    const instrument = catalog[id];
    assert.ok(instrument, id + " must be registered");
    assert.equal(instrument.items.length, 20, id + " item count");
    assert.equal(instrument.scale.length, 5, id + " response scale");
    assert.equal(instrument.dimensions.length, 4, id + " dimension count");
    assert.equal(instrument.dimensions.reduce((sum, dimension) => sum + dimension.itemNumbers.length, 0), 20);
    assert.equal(new Set(instrument.dimensions.flatMap(dimension => dimension.itemNumbers)).size, 20);
    assert.equal(instrument.reverseItems.length, 4);
    assert.equal(instrument.assessmentType, "self-report");
    assert.equal(instrument.standardized, false);
    assert.equal(instrument.diagnosticUse, false);
    assert.equal(workerSchemas.sesi16[id].length, 20);
    assert.equal(workerSchemas.sesi16[id].min, 1);
    assert.equal(workerSchemas.sesi16[id].max, 5);
    assert.match(instrument.clientInstruction, /bukan tes performa kognitif/);
    allItems.push(...instrument.items);
  }
  assert.equal(new Set(allItems).size, 300, "Cognitive item bank must not repeat an item");
});

test("cognitive scoring is deterministic, reverse-scores the keyed items, and remains descriptive only", () => {
  for (const id of expectedIds) {
    const instrument = catalog[id];
    const answers = Array(20).fill(3);
    answers[3] = 5;
    const result = instrument.score(answers);
    assert.equal(result.scoringStatus, "scored", id + " completed response set");
    assert.equal(result.total, 58, id + " reversed item must be scored as 1");
    assert.equal(result.totalRange, "20–100");
    assert.equal(result.domains.length, 4);
    assert.equal(result.domains.every(domain => domain.itemCount === 5), true);
    assert.equal(result.severity, "descriptive");
    assert.match(result.level, /tidak tersedia norma/);
    assert.match(result.interpretationNote, /bukan performa kognitif objektif/);
  }
});

test("Sesi 16 loads after the base and communication banks in the web client and PWA shell", () => {
  const communicationIndex = html.indexOf('communication-instruments.js?v=20261212-sesi16-v1');
  const cognitiveIndex = html.indexOf('cognitive-instruments.js?v=20261212-sesi16-v1');
  const personalityIndex = html.indexOf('session16-personality-instruments.js?v=20261212-sesi16-personality-v1');
  const mbtiIndex = html.indexOf('mbti-instrument.js?v=menu6-mbti40-v3');
  const guideIndex = html.indexOf('session16-counselor-guide.js?v=20261212-sesi16-guide-v1');
  const appIndex = html.indexOf('app-v20261210.js?v=menu6-all-assessments-v1');
  assert.ok(communicationIndex > html.indexOf('instruments.js?v=20261215-sesi25-explicit-skip-v2'));
  assert.ok(cognitiveIndex > communicationIndex);
  assert.ok(personalityIndex > cognitiveIndex);
  assert.ok(mbtiIndex > personalityIndex);
  assert.ok(guideIndex > mbtiIndex);
  assert.equal(catalog["MBTI-40-ID"].session16, false);
  assert.equal(catalog["MBTI-40-ID"].standaloneModule, true);
  assert.ok(appIndex > guideIndex);
  assert.match(html, /psych-tools-workflow\.js\?v=menu6-all-assessments-v2/);
});


test("Menu 6 exploratory banks match Worker schemas and score deterministically", () => {
  const ids = ["big5","hexaco","via","attachment","love-language","disc"];
  assert.deepEqual(Object.keys(genericCatalog).sort(), ids.slice().sort());
  for (const id of ids) {
    const bank = genericCatalog[id];
    const config = exploratoryConfigs[id];
    assert.ok(bank, id + " bank is registered");
    assert.ok(config, id + " Worker schema is registered");
    assert.equal(bank.itemCount, config.itemCount, id + " item count");
    assert.equal(bank.items.length, config.itemCount, id + " complete item bank");
    assert.equal(bank.dimensions.length, config.dimensions.length, id + " dimension count");
    for (const dimension of config.dimensions) {
      const subset = bank.items.slice(dimension.start, dimension.start + dimension.count);
      assert.equal(subset.length, dimension.count, id + " " + dimension.id + " count");
      assert.equal(subset.every(item => item.dimension === dimension.id), true, id + " " + dimension.id + " contiguous mapping");
      const reverseIndices = subset.map((item,index) => item.reverse ? index : -1).filter(index => index >= 0);
      assert.deepEqual(reverseIndices, Array.from(dimension.reverse || []), id + " " + dimension.id + " reverse key");
    }
    const result = genericScore(id, Array(bank.itemCount).fill(3));
    assert.equal(result.totalAnswered, bank.itemCount, id + " deterministic response count");
    assert.equal(result.scores.length, config.dimensions.length, id + " server/client dimensions");
    assert.equal(result.scores.every(score => score.scorePercent === 50), true, id + " neutral midpoint");
    assert.match(result.interpretationNote, /bukan diagnosis/);
    assert.match(bank.interpretationNote, /Bank butir orisinal/);
  }
});

test("Menu 6 publishes each exploratory module with signed links, separate storage, and PWA assets", () => {
  const ids = ["big5","hexaco","via","attachment","love-language","disc"];
  for (const id of ids) {
    assert.ok(app.includes('"personality-'+id+'"'), id + " link type is permitted");
    assert.ok(worker.includes('moduleId:"personality-'+id+'"'), id + " Worker module is permitted");
    assert.ok(workflow.includes('id:"'+id+'"'), id + " counselor card is present");
    assert.ok(workflow.includes('type:"personality-'+id+'"'), id + " counselor link action is mapped");
  }
  assert.match(genericHtml, /personality-assessments\.js\?v=menu6-assessments-v1/);
  assert.match(genericHtml, /personality-assessment-client\.js\?v=menu6-assessments-v1/);
  assert.match(genericClient, /\/api\/personality-submission/);
  assert.ok(serviceWorker.includes("/personality-assessment.html"));
  assert.ok(serviceWorker.includes("/personality-assessments.js?v=menu6-assessments-v1"));
  assert.ok(serviceWorker.includes("/personality-assessment-client.js?v=menu6-assessments-v1"));
  assert.match(workflow, /KODE SEMENTARA/);
  assert.ok(personalityPage.includes("mbti-instrument.js?v=menu6-mbti40-v3"));
});
