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
  const background = source.slice(
    source.indexOf("async function generateAutomaticDeterministicClinicalDraft("),
    source.indexOf("\nasync function handleSaveClientProgress")
  );
  const merge = extractFunction("mergeDeterministicClinicalDraftWithCounselorEdits");
  const sandbox = {};
  vm.runInNewContext(String.raw