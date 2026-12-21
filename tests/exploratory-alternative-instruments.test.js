const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("exploratory-alternative-instruments.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox);
const catalog = sandbox.window.ExploratoryAlternativeCatalog;

test("catalog is registered as exploratory, unvalidated, disabled, and hidden from respondents", () => {
  assert.equal(catalog.label, "Eksploratif, belum tervalidasi");
  assert.equal(catalog.enabled, false);
  assert.equal(catalog.respondentVisible, false);
  assert.deepEqual(Array.from(catalog.instrumentIds).sort(), ["KSR-8", "P3K-10", "PRNT-8", "PRP-12", "PRPS-8"]);
  for (const id of catalog.instrumentIds) {
    const instrument = catalog.get(id);
    assert.equal(instrument.enabled, false, id);
    assert.equal(instrument.respondentVisible, false, id);
    assert.equal(instrument.status, catalog.label, id);
  }
});

test("P3K-10 assigns item-specific response types and validates single, frequency, and multi-select answers", () => {
  const p3k = catalog.get("P3K-10");
  assert.equal(p3k.items.length, 10);
  assert.deepEqual(Array.from(p3k.items, item => item.responseType), [
    "single", "single", "single", "single", "frequency", "single", "location-multi", "multi-select", "single", "single"
  ]);
  assert.deepEqual(Array.from(p3k.items[0].options, option => option.value), ["yes", "no"]);
  assert.deepEqual(Array.from(p3k.items[4].options, option => option.value), ["never", "once", "2-3_times", "monthly", "weekly_or_more"]);
  assert.equal(p3k.items[6].responseType, "location-multi");
  assert.equal(p3k.items[7].responseType, "multi-select");

  const answers = {
    P3K_01: "yes", P3K_02: "no", P3K_03: "no", P3K_04: "yes",
    P3K_05: "2-3_times", P3K_06: "no", P3K_07: ["school", "online"],
    P3K_08: ["sleep", "concentration"], P3K_09: "no", P3K_10: "yes"
  };
  assert.equal(catalog.validate("P3K-10", answers).ok, true);
  assert.equal(catalog.validate("P3K-10", { ...answers, P3K_05: 3 }).ok, false);
  assert.equal(catalog.validate("P3K-10", { ...answers, P3K_07: ["school", "school"] }).ok, false);
  assert.equal(catalog.validate("P3K-10", { ...answers, P3K_08: ["none", "sleep"] }).ok, false);
});

test("P3K-10 has no score and flags item 9 plus safety-related answers for counselor review", () => {
  const base = {
    P3K_01: "no", P3K_02: "no", P3K_03: "no", P3K_04: "no",
    P3K_05: "never", P3K_06: "no", P3K_07: ["school"],
    P3K_08: ["none"], P3K_09: "no", P3K_10: "yes"
  };
  const safe = catalog.summarize("P3K-10", base);
  assert.equal(safe.ok, true);
  assert.equal(safe.score, null);
  assert.equal(safe.totalScore, null);
  assert.equal(safe.numericScoreAvailable, false);
  assert.equal(safe.requiresCounselorReview, false);

  for (const [field, value] of [
    ["P3K_03", "yes"], ["P3K_06", "yes"], ["P3K_08", ["safety_current"]], ["P3K_09", "yes"],
    ["P3K_10", "no"], ["P3K_10", "unsure"]
  ]) {
    const flagged = catalog.summarize("P3K-10", { ...base, [field]: value });
    assert.equal(flagged.requiresCounselorReview, true, field + "=" + JSON.stringify(value));
    assert.equal(flagged.counselorAlert.status, "pending_human_review");
    assert.equal(flagged.counselorAlert.automatedRiskClassification, false);
  }
  const ongoing = catalog.summarize("P3K-10", { ...base, P3K_09: "yes" });
  assert.equal(ongoing.counselorAlert.priority, "priority");
  assert.ok(ongoing.counselorAlert.reasons.some(reason => reason.includes("P3K_09")));
});

test("PRP-12 reports positive support and negative concerns separately without an overall mean", () => {
  const instrument = catalog.get("PRP-12");
  assert.equal(instrument.items.length, 12);
  const answers = [4,4,4,4,4,4,4,4,4,0,0,4];
  const result = catalog.summarize("PRP-12", answers);
  assert.equal(result.ok, true);
  assert.equal(result.groups.support.mean, 4);
  assert.equal(result.groups.concerns.mean, 0);
  assert.equal(result.overallMean, null);
  assert.equal(result.totalScore, null);
  assert.equal(result.numericScoreAvailable, false);
  assert.notEqual(result.groups.support.id, result.groups.concerns.id);
});

test("KSR-8 reports available resources and access barriers separately", () => {
  const instrument = catalog.get("KSR-8");
  assert.equal(instrument.items.length, 8);
  const result = catalog.summarize("KSR-8", [4,4,3,4,3,4,4,4]);
  assert.equal(result.ok, true);
  assert.equal(result.groups.resources.mean, 3.71);
  assert.equal(result.groups.barrier.mean, 4);
  assert.equal(result.overallMean, null);
  assert.equal(result.totalScore, null);
  assert.equal(result.numericScoreAvailable, false);
  assert.equal(result.groups.barrier.itemResponses.length, 1);
});

test("PRPS-8 and PRNT-8 are narrative-only, accept voluntary skips, and expose no numeric scale", () => {
  for (const id of ["PRPS-8", "PRNT-8"]) {
    const instrument = catalog.get(id);
    assert.equal(instrument.items.length, 8);
    assert.equal(instrument.scoring, "none");
    assert.equal(Object.hasOwn(instrument, "scale"), false);
    assert.doesNotMatch(instrument.instruction, /skala angka|skala numerik|0\s*=|1\s*=/i);
    const answers = ["Jawaban naratif", ...Array(7).fill("")];
    assert.equal(catalog.validate(id, answers).ok, true);
    const result = catalog.summarize(id, answers);
    assert.equal(result.ok, true);
    assert.equal(result.numericScoreAvailable, false);
    assert.equal(result.answeredCount, 1);
    assert.equal(result.skippedCount, 7);
    assert.equal(result.responses.length, 8);
    assert.equal(catalog.validate(id, Array(8).fill("x".repeat(4001))).ok, false);
  }
});

test("catalog cannot issue respondent links or change the existing questionnaire gate", () => {
  const app = fs.readFileSync("app-v20261210.js", "utf8");
  const worker = fs.readFileSync("worker.js", "utf8");
  const dashboard = fs.readFileSync("clinical-assessment-dashboard.js", "utf8");
  const index = fs.readFileSync("index.html", "utf8");
  const sw = fs.readFileSync("sw-v11.js", "utf8");
  assert.doesNotMatch(app, /P3K-10|PRP-12|KSR-8|PRPS-8|PRNT-8/);
  assert.match(app, /enabled: false, mode: "pending_review"/);
  assert.match(worker, /pausedQuestionnaireApi/);
  assert.match(worker, /QUESTIONNAIRE_ENTRY_PAUSED/);
  assert.doesNotMatch(worker, /P3K-10|PRP-12|KSR-8|PRPS-8|PRNT-8/);
  assert.match(dashboard, /mountExploratoryAlternativeReviewCatalog/);
  assert.match(dashboard, /psikolog\/konselor penanggung jawab/);
  assert.match(index, /exploratory-alternative-instruments\.js\?v=20261222-disabled-review-v1/);
  assert.match(index, /clinical-assessment-dashboard\.js\?v=20261214-session25-examiner-panels-v1/);
  assert.match(sw, /exploratory-alternative-instruments\.js\?v=20261222-disabled-review-v1/);
});
