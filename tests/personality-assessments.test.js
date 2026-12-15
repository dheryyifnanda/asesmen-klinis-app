const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const bankSource = fs.readFileSync("personality-assessments.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(bankSource, sandbox);
const catalog = sandbox.window.PERSONALITY_ASSESSMENTS;
const score = sandbox.window.scorePersonalityAssessment;
const worker = fs.readFileSync("worker.js", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const appBundle = fs.readFileSync("app-v20261210.js", "utf8");
const html = fs.readFileSync("personality-assessment.html", "utf8");
const pageClient = fs.readFileSync("personality-assessment-client.js", "utf8");
const index = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");

test("Menu 6 exposes six separate original exploratory assessment banks with the agreed item counts", () => {
  assert.deepEqual(Object.keys(catalog).sort(), ["attachment","big5","disc","hexaco","love-language","via"].sort());
  const expected = {big5:30,hexaco:36,via:24,attachment:24,"love-language":25,disc:24};
  for (const [id,count] of Object.entries(expected)) {
    assert.equal(catalog[id].items.length, count, id + " item count");
    assert.ok(catalog[id].dimensions.length > 0, id + " dimensions");
    assert.ok(catalog[id].items.every(item => catalog[id].dimensions.some(d => d.id === item.dimension)), id + " item-to-dimension mapping");
    assert.ok(catalog[id].items.every(item => item.text.trim().length > 10), id + " original item wording");
    const normalized = catalog[id].items.map(item => item.text.normalize("NFKC").trim().toLocaleLowerCase("id-ID"));
    assert.equal(new Set(normalized).size, normalized.length, id + " must not repeat item wording");
  }
});

test("all Menu 6 exploratory modules calculate deterministic descriptive scores without clinical cutoffs", () => {
  for (const [id,instrument] of Object.entries(catalog)) {
    const result = score(id, Array(instrument.items.length).fill(3));
    assert.equal(result.totalAnswered, instrument.items.length);
    assert.equal(result.scores.length, instrument.dimensions.length);
    assert.ok(result.scores.every(item => item.scorePercent === 50 && item.mean === 3));
    assert.equal(result.severity, "descriptive");
    assert.match(result.interpretationNote, /Tidak memiliki norma populasi/);
  }
  assert.throws(() => score("big5", Array(29).fill(3)));
  assert.throws(() => score("hexaco", Array(36).fill(6)));
});

test("the generic respondent page binds a signed invitation to the requested module and consent", () => {
  assert.match(html, /id="personality-form"/);
  assert.match(html, /id="signature-pad"/);
  assert.match(html, /id="consent"/);
  assert.match(html, /personality-assessments\.js\?v=menu6-assessments-v1/);
  assert.match(html, /personality-assessment-client\.js\?v=menu6-assessments-v1/);
  assert.match(pageClient, /data\.module!==moduleId/);
  assert.match(pageClient, /data\.type!==moduleId/);
  assert.match(pageClient, /personality-reflection-consent-v1/);
  assert.match(pageClient, /api\/personality-submission/);
  assert.match(pageClient, /signatureDataUrl:canvas\.toDataURL\("image\/png"\)/);
});

test("Worker issues, resolves, stores, and retrieves each standalone Menu 6 module separately", () => {
  for (const moduleId of ["personality-big5","personality-hexaco","personality-via","personality-attachment","personality-love-language","personality-disc"]) {
    assert.ok(worker.includes('"' + moduleId + '"'), moduleId + " Worker allow-list");
  }
  assert.match(worker, /PERSONALITY_MODULE_IDS\.includes\(type\)/);
  assert.match(worker, /PERSONALITY_MODULE_IDS\.includes\(link\.module\)/);
  assert.match(worker, /handleSaveExploratoryPersonalitySubmission/);
  assert.match(worker, /instrumentId === "all"/);
  assert.ok(worker.includes('const key="personality-submission:"+clientId+":"+instrumentId'));
  assert.match(worker, /signatureMethod !== "touchscreen-or-pointer"/);
  assert.match(worker, /SESSION_CONSENT_REQUIRED|personality-reflection-consent-v1/);
});

test("app and production bundle issue the correct independent module URLs and remain synchronized", () => {
  assert.equal(app, appBundle);
  for (const moduleId of ["personality-big5","personality-hexaco","personality-via","personality-attachment","personality-love-language","personality-disc"]) {
    assert.ok(app.includes('"' + moduleId + '"'), moduleId + " app allow-list");
  }
  assert.match(app, /personality-assessment\.html/);
  assert.match(app, /url\.searchParams\.set\("instrument", type\.slice\("personality-"\.length\)\)/);
  assert.match(index, /app-v20261210\.js\?v=menu6-all-assessments-v1/);
  assert.match(index, /psych-tools-workflow\.js\?v=menu6-all-assessments-v1/);
});

test("PWA shell precaches the generic assessment page and all Menu 6 assets under the current cache namespace", () => {
  assert.match(sw, /asesmen-klinis-shell-v62-menu6-all-assessments-/);
  assert.ok(sw.includes("/personality-assessment.html"));
  assert.ok(sw.includes("/personality-assessments.js?v=menu6-assessments-v1"));
  assert.ok(sw.includes("/personality-assessment-client.js?v=menu6-assessments-v1"));
  assert.ok(sw.includes("/personality.html"));
  assert.ok(sw.includes("/personality-client.js?v=menu6-mbti40-v1"));
});
