const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const workerSource = fs.readFileSync("worker.js", "utf8");
function extractFunction(name) {
  const start = workerSource.indexOf("function " + name + "(");
  assert.notEqual(start, -1, "Worker function exists: " + name);
  const end = workerSource.indexOf("\n}\n", start);
  assert.notEqual(end, -1, "Worker function end exists: " + name);
  return workerSource.slice(start, end + 2);
}
const sandbox = {};
vm.runInNewContext(
  extractFunction("schemaHasDual") + "\n" +
  extractFunction("validateSessionSubmission") + "\n" +
  extractFunction("calculateServerClinicalScores") + "\n" +
  extractFunction("buildDeterministicClinicalDraftFromStoredRecord"),
  sandbox
);

function makeRecord(answers) {
  return {
    completedSessions: ["sesi3"],
    submissions: {
      sesi3: { answers, savedAt: "2026-12-07T10:00:00.000Z", completed: true }
    }
  };
}

test("server scoring derives PHQ-9 results from stored synthetic answers", () => {
  const scores = sandbox.calculateServerClinicalScores("sesi3", {
    "PHQ-9": [1,1,1,0,0,0,0,0,1]
  });
  assert.match(scores["PHQ-9"].display, /4 \/ 27/);
  assert.equal(scores["PHQ-9"].source, "server_calculated");
  assert.match(scores["PHQ-9"].interpretationNote, /bukan diagnosis/);
});

test("server draft has six sections and derives safety flag from stored PHQ-9 item 9", () => {
  const answers = {
    "PHQ-9": [0,0,0,0,0,0,0,0,1],
    "WHO-5": [3,3,3,3,3],
    "GAD-7": [0,0,0,0,0,0,0],
    "DASS-21": Array(21).fill(0),
    "WHODAS-2-12": Array(12).fill(0)
  };
  const record = makeRecord(answers);
  record.clinicalReview = {
    predisposing: "Catatan sintetis predisposisi",
    precipitating: "Catatan sintetis presipitasi",
    maintaining: "",
    protectiveCrossVal: "Dukungan sosial sintetis",
    suicidalIdeation: false,
    intentPlan: false
  };
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord(
    "CLI-SYNTHETIC-001", "sesi3", record, null
  );
  assert.equal(generated.ok, true);
  assert.equal(Object.keys(generated.draft.sections).length, 6);
  assert.equal(generated.draft.provider, "Deterministic Rules (Tanpa AI)");
  assert.equal(generated.draft.model, "none");
  assert.equal(generated.draft.reviewRequired, true);
  assert.match(generated.draft.sections.scoringResult, /PHQ-9/);
  assert.match(generated.draft.sections.clinicalIssuesAndFollowUp, /TINJAUAN KESELAMATAN SEGERA/);
  assert.match(generated.draft.sections.caseConceptualization, /Catatan sintetis predisposisi/);
  assert.match(generated.draft.sections.protocolValidityEvaluation, /tidak digunakan untuk menyimpulkan validitas/);
  assert.match(generated.draft.sections.crossValidationTriangulation, /belum dapat disimpulkan/);
});

test("server draft refuses a session whose stored submission is incomplete", () => {
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord(
    "CLI-SYNTHETIC-002",
    "sesi3",
    makeRecord({ "PHQ-9": [0,0,0] }),
    null
  );
  assert.equal(generated.ok, false);
  assert.match(generated.message, /belum lengkap/);
});

test("server draft keeps PHQ-9 item 9 negative when stored answer is zero", () => {
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord(
    "CLI-SYNTHETIC-003",
    "sesi3",
    makeRecord({
      "PHQ-9": [0,0,0,0,0,0,0,0,0],
      "WHO-5": [3,3,3,3,3],
      "GAD-7": [0,0,0,0,0,0,0],
      "DASS-21": Array(21).fill(0),
      "WHODAS-2-12": Array(12).fill(0)
    }),
    null
  );
  assert.equal(generated.ok, true);
  assert.match(generated.draft.sections.clinicalIssuesAndFollowUp, /Tidak ada pemicu keselamatan otomatis/);
});

test("carries a positive PHQ-9 item 9 forward when a later session is analyzed", () => {
  const record = makeRecord({
    "PHQ-9": [0,0,0,0,0,0,0,0,1],
    "WHO-5": [3,3,3,3,3],
    "GAD-7": [0,0,0,0,0,0,0],
    "DASS-21": Array(21).fill(0),
    "WHODAS-2-12": Array(12).fill(0)
  });
  record.completedSessions.push("sesi4");
  record.submissions.sesi4 = {
    answers: { "KONDISI-TERKINI-25": Array(25).fill(0) },
    savedAt: "2026-12-07T11:00:00.000Z",
    completed: true
  };
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord(
    "CLI-SYNTHETIC-004", "sesi4", record, null
  );
  assert.equal(generated.ok, true);
  assert.match(generated.draft.sections.clinicalIssuesAndFollowUp, /TINJAUAN KESELAMATAN SEGERA/);
});


test("recomputed draft reflects changed stored answers instead of stale assessment results", () => {
  const initialRecord = makeRecord({
    "PHQ-9": [0,0,0,0,0,0,0,0,0],
    "WHO-5": [3,3,3,3,3],
    "GAD-7": [0,0,0,0,0,0,0],
    "DASS-21": Array(21).fill(0),
    "WHODAS-2-12": Array(12).fill(0)
  });
  const initial = sandbox.buildDeterministicClinicalDraftFromStoredRecord("CLI-SYNTHETIC-SYNC", "sesi3", initialRecord, null);
  assert.equal(initial.ok, true);
  assert.match(initial.draft.sections.scoringResult, /PHQ-9: 0 \/ 27/);
  assert.match(initial.draft.sections.clinicalIssuesAndFollowUp, /Tidak ada pemicu keselamatan otomatis/);

  const updatedRecord = makeRecord({
    "PHQ-9": [0,0,0,0,0,0,0,0,1],
    "WHO-5": [3,3,3,3,3],
    "GAD-7": [0,0,0,0,0,0,0],
    "DASS-21": Array(21).fill(0),
    "WHODAS-2-12": Array(12).fill(0)
  });
  const updated = sandbox.buildDeterministicClinicalDraftFromStoredRecord("CLI-SYNTHETIC-SYNC", "sesi3", updatedRecord, null);
  assert.equal(updated.ok, true);
  assert.match(updated.draft.sections.scoringResult, /PHQ-9: 1 \/ 27/);
  assert.match(updated.draft.sections.clinicalIssuesAndFollowUp, /TINJAUAN KESELAMATAN SEGERA/);
  assert.notEqual(updated.draft.sections.scoringResult, initial.draft.sections.scoringResult);
});

test("latest draft aggregates all completed assessment sessions", () => {
  const record = makeRecord({
    "PHQ-9": [0,0,0,0,0,0,0,0,0],
    "WHO-5": [3,3,3,3,3],
    "GAD-7": [0,0,0,0,0,0,0],
    "DASS-21": Array(21).fill(0),
    "WHODAS-2-12": Array(12).fill(0)
  });
  record.completedSessions.push("sesi4");
  record.submissions.sesi4 = { answers: { "KONDISI-TERKINI-25": Array(25).fill(1) }, savedAt: "2026-12-07T11:00:00.000Z", completed: true };
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord("CLI-SYNTHETIC-ALL-SESSIONS", "sesi4", record, null);
  assert.equal(generated.ok, true);
  assert.deepEqual(Array.from(generated.draft.sourceSessions).sort(), ["sesi3", "sesi4"]);
  assert.match(generated.draft.sections.scoringResult, /SESI3/);
  assert.match(generated.draft.sections.scoringResult, /SESI4/);
});

test("structured summaries cover all instruments across validated sessions", () => {
  const record = {
    completedSessions: ["sesi1", "sesi2", "sesi3", "sesi4"],
    submissions: {
      sesi1: { answers: {
        "DERS-16": Array(16).fill(3),
        "LEC-5": Array(17).fill(0),
        "PCL-5": Array(20).fill(1)
      }, completed: true, savedAt: "2026-12-08T01:00:00.000Z" },
      sesi2: { answers: {
        "ACES": Array(10).fill(0),
        "POLA-ASUH": Array.from({length:10}, () => ({ibu:1, ayah:1})),
        "BULLYING": Array(5).fill(0),
        "ECR-12": Array(12).fill(4)
      }, bullyingContextAnswers: ["","","",""], completed: true, savedAt: "2026-12-08T02:00:00.000Z" },
      sesi3: { answers: {
        "WHO-5": Array(5).fill(3),
        "PHQ-9": [0,0,0,0,0,0,0,0,1],
        "GAD-7": Array(7).fill(0),
        "DASS-21": Array(21).fill(0),
        "WHODAS-2-12": Array(12).fill(0)
      }, completed: true, savedAt: "2026-12-08T03:00:00.000Z" },
      sesi4: { answers: { "KONDISI-TERKINI-25": Array(25).fill(1) }, completed: true, savedAt: "2026-12-08T04:00:00.000Z" }
    }
  };
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord("CLI-SYNTHETIC-MULTI", "sesi4", record, null);
  assert.equal(generated.ok, true);
  const summary = generated.draft.ringkasan_instrumen;
  assert.equal(Object.keys(summary).length, 13);
  for (const key of ["ders16","lec5","pcl5","aces","parenting","bullying","ecr12","who5","phq9","gad7","dass21","whodas12","session4"]) {
    assert.equal(summary[key].tersedia, true, key + " summary should be available");
    assert.ok(summary[key].ringkasan.length > 0, key + " should have a display summary");
  }
  assert.equal(generated.draft.instrument_scores_by_session.sesi1["PCL-5"].source, "server_calculated");
  assert.deepEqual(Array.from(generated.draft.critical_flags, flag => flag.code), ["PHQ9_ITEM9_POSITIVE"]);
  assert.equal(generated.draft.critical_flags[0].level, "human_review_required");
});

test("high symptom scores do not create suicide-risk flags without PHQ-9 item 9 or counselor concern", () => {
  const record = {
    completedSessions: ["sesi1", "sesi3"],
    submissions: {
      sesi1: { answers: {
        "DERS-16": Array(16).fill(5),
        "LEC-5": Array(17).fill(0),
        "PCL-5": Array(20).fill(4)
      }, completed: true },
      sesi3: { answers: {
        "WHO-5": Array(5).fill(0),
        "PHQ-9": [3,3,3,3,3,3,3,3,0],
        "GAD-7": Array(7).fill(3),
        "DASS-21": Array(21).fill(3),
        "WHODAS-2-12": Array(12).fill(4)
      }, completed: true }
    }
  };
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord("CLI-SYNTHETIC-NO-RISK-INFERENCE", "sesi3", record, null);
  assert.equal(generated.ok, true);
  assert.deepEqual(Array.from(generated.draft.critical_flags), []);
});
