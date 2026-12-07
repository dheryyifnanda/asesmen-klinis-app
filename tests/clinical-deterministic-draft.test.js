const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync("clinical-deterministic-draft.js", "utf8"), sandbox);
const generator = sandbox.window.ClinicalDeterministicDraft;

const sessionConfig = {
  sesi1: { title: "Trauma & Regulasi", instruments: ["PHQ-9", "DERS-16"] },
  sesi2: { title: "Perkembangan & Relasi", instruments: ["ACES"] }
};
const instruments = {
  "PHQ-9": {
    shortName: "PHQ-9", items: Array(9).fill("item"),
    score: (answers) => ({
      total: answers.reduce((sum, value) => sum + value, 0),
      item9: answers[8],
      display: answers.reduce((sum, value) => sum + value, 0) + " / 27",
      level: "Deskriptif — periksa manual instrumen"
    })
  },
  "DERS-16": {
    shortName: "DERS-16", items: Array(16).fill("item"),
    score: (answers) => ({ total: answers.reduce((sum, value) => sum + value, 0), display: "16 / 80", level: "Deskriptif" })
  },
  "ACES": {
    shortName: "ACES", items: Array(10).fill("item"),
    score: (answers) => ({ total: answers.reduce((sum, value) => sum + value, 0), display: "2 / 10", level: "Deskriptif" })
  }
};
sandbox.window.ResponseValidityModule = {
  assessValidity: () => ({ status: "Belum cukup data", flags: [] }),
  checkCrossInstrumentConsistency: () => []
};

test("creates all six sections without invoking an AI provider", () => {
  const draft = generator.generate({
    clientId: "CLI-SYNTHETIC-001",
    sessionKey: "sesi2",
    completedSessions: ["sesi1", "sesi2"],
    sessionConfig,
    instruments,
    submissions: {
      sesi1: { answers: { "PHQ-9": [0,0,0,0,0,0,0,0,0], "DERS-16": Array(16).fill(1) } },
      sesi2: { answers: { "ACES": [1,0,0,0,0,0,0,0,0,1] } }
    }
  });
  assert.equal(Object.keys(draft.sections).length, 6);
  assert.equal(draft.provider, "Deterministic Rules (Tanpa AI)");
  assert.equal(draft.model, "none");
  assert.equal(draft.reviewRequired, true);
  assert.match(draft.sections.scoringResult, /SESI1/);
  assert.match(draft.sections.scoringResult, /SESI2/);
  assert.match(draft.sections.normAndCutoffInterpretation, /eksploratif/);
  assert.match(draft.content, /FORMULASI KASUS/);
});

test("flags positive PHQ-9 item 9 for human safety review, not automated risk classification", () => {
  const draft = generator.generate({
    clientId: "CLI-SYNTHETIC-002",
    sessionKey: "sesi1",
    completedSessions: ["sesi1"],
    sessionConfig,
    instruments,
    submissions: { sesi1: { answers: { "PHQ-9": [0,0,0,0,0,0,0,0,1] } } }
  });
  assert.match(draft.sections.clinicalIssuesAndFollowUp, /TINJAUAN KESELAMATAN SEGERA OLEH KONSELOR/);
  assert.match(draft.sections.clinicalIssuesAndFollowUp, /tidak menetapkan tingkat risiko/);
});

test("does not score incomplete questionnaires", () => {
  const draft = generator.generate({
    clientId: "CLI-SYNTHETIC-003",
    sessionKey: "sesi1",
    completedSessions: ["sesi1"],
    sessionConfig,
    instruments,
    submissions: { sesi1: { answers: { "PHQ-9": [0,0,0] } } }
  });
  assert.match(draft.sections.scoringResult, /Belum ada skor lengkap/);
});
