const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("worker.js", "utf8");
function extractFunction(name) {
  const start = source.indexOf("function " + name + "(");
  assert.notEqual(start, -1);
  const end = source.indexOf("\n}\n", start);
  assert.notEqual(end, -1);
  return source.slice(start, end + 2);
}
const sandbox = {};
vm.runInNewContext(
  extractFunction("formatClinicalReportSections") + "\n" +
  extractFunction("mergeClinicalReportSectionsWithDeterministicSource"),
  sandbox
);

test("latest deterministic scoring overrides stale report edits while narrative edits remain", () => {
  const merged = sandbox.mergeClinicalReportSectionsWithDeterministicSource(
    { scoringResult: "Skor baru dari jawaban server", caseConceptualization: "Formulasi otomatis" },
    { scoringResult: "Skor lama dari laporan", caseConceptualization: "Formulasi konselor" }
  );
  assert.equal(merged.scoringResult, "Skor baru dari jawaban server");
  assert.equal(merged.caseConceptualization, "Formulasi konselor");
});

test("report content string is rebuilt from the synchronized section values", () => {
  const sections = {
    scoringResult: "Skor terbaru",
    normAndCutoffInterpretation: "Interpretasi",
    protocolValidityEvaluation: "Validitas",
    crossValidationTriangulation: "Triangulasi",
    caseConceptualization: "Formulasi",
    clinicalIssuesAndFollowUp: "Tindak lanjut"
  };
  const content = sandbox.formatClinicalReportSections(sections);
  assert.match(content, /1\. HASIL SKORING\nSkor terbaru/);
  assert.match(content, /6\. RUMUSAN MASALAH KLINIS/);
  assert.doesNotMatch(content, /Skor lama/);
});

test("background regeneration refreshes stale scoring and preserves counselor narrative edits", async () => {
  const start = source.indexOf("async function generateAutomaticDeterministicClinicalDraft(");
  const end = source.indexOf("\nasync function handleSaveClientProgress", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const background = source.slice(start, end);
  const merge = extractFunction("mergeDeterministicClinicalDraftWithCounselorEdits");
  const stubs = [
    'function validClientId(value) { return value === "CLI-001"; }',
    'function buildDeterministicClinicalDraftFromStoredRecord(clientId, sessionKey) { return { ok: true, draft: { clientId, sessionKey, sections: { scoringResult: "Skor terbaru dari jawaban server", normAndCutoffInterpretation: "Interpretasi terbaru", protocolValidityEvaluation: "Validitas terbaru", crossValidationTriangulation: "Triangulasi terbaru", caseConceptualization: "Formulasi otomatis", clinicalIssuesAndFollowUp: "Tindak lanjut otomatis" } } }; }',
    'async function appendClinicalAudit() {}'
  ].join("\n");
  const runtime = {};
  vm.runInNewContext(stubs + "\n" + merge + "\n" + background, runtime);
  const key = "ai-clinical-draft:CLI-001:sesi3";
  const values = new Map([
    [key, JSON.stringify({
      clientId: "CLI-001", sessionKey: "sesi3",
      counselorEditedSections: ["scoringResult", "caseConceptualization"],
      sections: { scoringResult: "Skor lama", caseConceptualization: "Formulasi yang ditulis konselor" }
    })],
    ["client:CLI-001", JSON.stringify({ completedSessions: ["sesi3"] })]
  ]);
  const env = { ASESMEN_KV: {
    get: async name => values.get(name) || null,
    put: async (name, value) => { values.set(name, value); }
  }};
  await runtime.generateAutomaticDeterministicClinicalDraft(env, "CLI-001", "sesi3");
  const saved = JSON.parse(values.get(key));
  assert.equal(saved.sections.scoringResult, "Skor terbaru dari jawaban server");
  assert.equal(saved.sections.caseConceptualization, "Formulasi yang ditulis konselor");
  assert.deepEqual(Array.from(saved.counselorEditedSections), ["caseConceptualization"]);
});
