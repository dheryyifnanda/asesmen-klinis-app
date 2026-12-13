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
  'const QUESTIONNAIRE_SESSION_KEYS = Object.freeze(["sesi1","sesi2","sesi3","sesi4","sesi5","sesi6","sesi7","sesi8","sesi9","sesi10","sesi11","sesi12","sesi13"]);\n' +
  extractFunction("schemaHasDual") + "\n" +
  extractFunction("validateSessionSubmission") + "\n" +
  extractFunction("calculateServerClinicalScores") + "\n" +
  extractFunction("buildDeterministicClinicalDraftFromStoredRecord") + "\n" +
  extractFunction("mergeDeterministicClinicalDraftWithCounselorEdits"),
  sandbox
);

function makeRecord(answers) {
  const completeAnswers = Object.assign({ "PANAS-20": Array(20).fill(1) }, answers);
  return {
    completedSessions: ["sesi3"],
    submissions: {
      sesi3: { answers: completeAnswers, savedAt: "2026-12-07T10:00:00.000Z", completed: true }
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

test("server draft has seven sections and derives safety flag from stored PHQ-9 item 9", () => {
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
  assert.equal(Object.keys(generated.draft.sections).length, 7);
  assert.equal(generated.draft.provider, "Aturan Deterministik");
  assert.equal(generated.draft.model, "none");
  assert.equal(generated.draft.reviewRequired, true);
  assert.match(generated.draft.sections.scoringResult, /PHQ-9/);
  assert.match(generated.draft.sections.recommendationDirection, /Belum tersedia dari aturan skoring deterministik/);
  assert.ok(generated.draft.content.includes("2. REKOMENDASI ARAH INTERVENSI KLINIS"));
  assert.ok(generated.draft.content.includes("3. HASIL ASESMEN PSIKOLOGIS"));
  assert.equal(generated.draft.content.includes("\\n"), false);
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

test("merge refreshes derived scoring from current answers but preserves counselor-authored clinical sections", () => {
  const generatedDraft = {
    ok: true,
    draft: {
      clientId: "CLI-SYNTHETIC-MERGE",
      sessionKey: "sesi3",
      sections: {
        scoringResult: "Skor terbaru: PHQ-9 4 / 27",
        normAndCutoffInterpretation: "Interpretasi terbaru",
        protocolValidityEvaluation: "Validitas terbaru",
        crossValidationTriangulation: "Triangulasi terbaru",
        caseConceptualization: "Formulasi otomatis",
        clinicalIssuesAndFollowUp: "Tindak lanjut otomatis"
      },
      content: "generated"
    }
  };
  const existingDraft = {
    clientId: "CLI-SYNTHETIC-MERGE",
    sessionKey: "sesi3",
    counselorEditedSections: ["scoringResult", "caseConceptualization", "clinicalIssuesAndFollowUp"],
    sections: {
      scoringResult: "Skor lama yang sudah diedit",
      caseConceptualization: "Formulasi yang ditulis konselor",
      clinicalIssuesAndFollowUp: "Rencana tindak lanjut konselor"
    }
  };
  const merged = sandbox.mergeDeterministicClinicalDraftWithCounselorEdits(
    generatedDraft, existingDraft, "Konselor Sintetis"
  );
  assert.equal(merged.sections.scoringResult, "Skor terbaru: PHQ-9 4 / 27");
  assert.equal(merged.sections.caseConceptualization, "Formulasi yang ditulis konselor");
  assert.equal(merged.sections.clinicalIssuesAndFollowUp, "Rencana tindak lanjut konselor");
  assert.deepEqual(Array.from(merged.counselorEditedSections), ["caseConceptualization", "clinicalIssuesAndFollowUp"]);
  assert.match(merged.content, /Skor terbaru: PHQ-9 4 \/ 27/);
});

test("merge never carries counselor edits across a different client or session", () => {
  const generatedDraft = {
    draft: {
      clientId: "CLI-SYNTHETIC-CURRENT",
      sessionKey: "sesi2",
      sections: {
        scoringResult: "Skor sumber",
        normAndCutoffInterpretation: "Norma sumber",
        protocolValidityEvaluation: "Validitas sumber",
        crossValidationTriangulation: "Triangulasi sumber",
        caseConceptualization: "Formulasi sumber",
        clinicalIssuesAndFollowUp: "Tindak lanjut sumber"
      }
    }
  };
  const foreignDraft = {
    clientId: "CLI-SYNTHETIC-OTHER",
    sessionKey: "sesi2",
    counselorEditedSections: ["caseConceptualization"],
    sections: { caseConceptualization: "Catatan klien lain" }
  };
  const merged = sandbox.mergeDeterministicClinicalDraftWithCounselorEdits(generatedDraft, foreignDraft, "Konselor");
  assert.equal(merged.sections.caseConceptualization, "Formulasi sumber");
  assert.deepEqual(Array.from(merged.counselorEditedSections), []);
});


test("deterministic report emits seven sections in requested order and readable line breaks", () => {
  const record = makeRecord({
    "PHQ-9": [1,0,0,0,0,0,0,0,0],
    "WHO-5": [3,3,3,3,3],
    "GAD-7": [0,0,0,0,0,0,0],
    "DASS-21": Array(21).fill(0),
    "WHODAS-2-12": Array(12).fill(0)
  });
  const result = sandbox.buildDeterministicClinicalDraftFromStoredRecord("CLI-SYNTHETIC-ORDER", "sesi3", record, null);
  assert.equal(result.ok, true);
  assert.deepEqual(Object.keys(result.draft.sections), [
    "scoringResult", "recommendationDirection", "normAndCutoffInterpretation",
    "protocolValidityEvaluation", "crossValidationTriangulation",
    "caseConceptualization", "clinicalIssuesAndFollowUp"
  ]);
  const newline = String.fromCharCode(10);
  assert.ok(result.draft.sections.scoringResult.includes("SESI3 — hasil skoring" + newline));
  assert.ok(result.draft.sections.scoringResult.includes("- PHQ-9:"));
  assert.equal(result.draft.sections.scoringResult.includes(String.fromCharCode(92) + "n"), false);
  assert.equal(result.draft.sections.scoringResult.includes("/n"), false);
  assert.ok(result.draft.content.includes("1. RINGKASAN SKOR & HASIL INSTRUMEN" + newline));
  assert.ok(result.draft.content.includes("2. REKOMENDASI ARAH INTERVENSI KLINIS" + newline));
  assert.ok(result.draft.content.includes("7. RUMUSAN MASALAH KLINIS"));
});

test("server scoring calculates PANAS Positive and Negative Affect separately", () => {
  const scores = sandbox.calculateServerClinicalScores("sesi3", {
    "PANAS-20": [5,1,5,1,5,1,1,1,5,5,1,5,1,5,1,5,5,1,5,1]
  });
  assert.match(scores["PANAS-20"].display,/Afek Positif: 50 \/ 50 \| Afek Negatif: 10 \/ 50/);
  assert.match(scores["PANAS-20"].level,/Dua subskala deskriptif/);
  assert.match(scores["PANAS-20"].interpretationNote,/belum divalidasi secara psikometrik/);
});
