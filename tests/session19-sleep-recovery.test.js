const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("app-v20261210.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");
const source = fs.readFileSync("session19-sleep-recovery-instruments.js", "utf8");

const sandbox = { window: {} };
vm.runInNewContext(
  fs.readFileSync("instruments.js", "utf8") +
  fs.readFileSync("communication-instruments.js", "utf8") +
  fs.readFileSync("cognitive-instruments.js", "utf8") +
  fs.readFileSync("session16-personality-instruments.js", "utf8") +
  fs.readFileSync("session17-soft-skills-instruments.js", "utf8") +
  fs.readFileSync("session18-self-protection-instruments.js", "utf8") +
  source + "\nglobalThis.__catalog = INSTRUMENTS; globalThis.__s19 = window.PsychologySession19Catalog;",
  sandbox
);

test("IPTP-24 registers 24 original items across four six-item dimensions", () => {
  const instrument = sandbox.__catalog["IPTP-24"];
  assert.ok(instrument);
  assert.equal(instrument.items.length, 24);
  assert.equal(instrument.scale.length, 5);
  assert.equal(instrument.dimensions.length, 4);
  assert.equal(sandbox.__s19.itemCount, 24);
  assert.equal(sandbox.__s19.dimensionCount, 4);
  assert.equal(instrument.standardized, false);
  assert.equal(instrument.diagnosticUse, false);
  assert.equal(instrument.exploratory, true);
  assert.equal(instrument.targetPopulation, "Dewasa (18 tahun ke atas)");
  assert.match(instrument.clientInstruction, /18 tahun ke atas/);
});

test("IPTP-24 client scoring returns descriptive domain summaries and no clinical category", () => {
  const instrument = sandbox.__catalog["IPTP-24"];
  const result = instrument.score(Array(24).fill(2));
  assert.equal(result.total, 48);
  assert.equal(result.totalRange, "0–96");
  assert.equal(result.domains.length, 4);
  assert.ok(result.domains.every(domain => domain.total === 12 && domain.range === "0–24"));
  assert.equal(result.severity, "descriptive");
  assert.match(result.level, /tidak ada norma, cut-off, kategori keparahan, atau diagnosis/i);
  assert.match(result.interpretationNote, /belum tervalidasi/i);
  assert.equal(instrument.score(Array(23).fill(2)).scoringStatus, "incomplete");
  assert.equal(instrument.score(Array(24).fill(5)).scoringStatus, "incomplete");
});

test("IPTP-24 Worker validation and deterministic scores match client results", () => {
  assert.match(worker, /sesi19: \{ "IPTP-24": \{ length:24, min:0, max:4 \} \}/);
  assert.match(worker, /const QUESTIONNAIRE_SESSION_KEYS = Object\.freeze\(\[[^\]]*"sesi19"\]\)/);
  const start = worker.indexOf("function calculateServerClinicalScores(");
  const end = worker.indexOf("\nfunction mergeDeterministicClinicalDraftWithCounselorEdits", start);
  assert.ok(start >= 0 && end > start);
  const scoringSandbox = {};
  vm.runInNewContext(worker.slice(start, end) + "\nglobalThis.__calculate = calculateServerClinicalScores;", scoringSandbox);
  const answers = Array.from({length:24}, (_, index) => index % 5);
  const client = sandbox.__catalog["IPTP-24"].score(answers);
  const server = scoringSandbox.__calculate("sesi19", {"IPTP-24":answers})["IPTP-24"];
  assert.ok(server);
  assert.equal(server.totalDescriptive, client.total);
  assert.deepEqual(
    Array.from(server.domains, d => [d.name,d.total,d.mean]),
    Array.from(client.domains, d => [d.name,d.total,d.mean])
  );
  assert.equal(server.exploratory, true);
  assert.equal(server.assessmentType, "self-report");
  assert.deepEqual(Object.keys(scoringSandbox.__calculate("sesi19", {"IPTP-24":Array(23).fill(2)})), []);
  assert.deepEqual(Object.keys(scoringSandbox.__calculate("sesi19", {"IPTP-24":Array(24).fill(5)})), []);
});

test("Sesi 19 is loaded by the client and PWA shell with its own cache version", () => {
  assert.match(app, /sesi19:\{key:"sesi19",label:"Sesi 19"/);
  assert.match(html, /session19-sleep-recovery-instruments\.js\?v=20261212-sesi19-v1/);
  assert.match(sw, /session19-sleep-recovery-instruments\.js\?v=20261212-sesi19-v1/);
  assert.match(sw, /asesmen-klinis-shell-v35-session19-/);
});
