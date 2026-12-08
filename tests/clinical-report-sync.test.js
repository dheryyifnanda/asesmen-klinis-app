const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("worker.js", "utf8");
function extractFunction(name) {
  let start = source.indexOf("async function " + name + "(");
  if (start < 0) start = source.indexOf("function " + name + "(");
  assert.notEqual(start, -1, "missing function " + name);
  const end = source.indexOf("\n}\n", start);
  assert.notEqual(end, -1, "unterminated function " + name);
  return source.slice(start, end + 2);
}

test("report context rebuilds scores from the latest completed server submission", async () => {
  const contextFunction = extractFunction("readServerClinicalReportContext");
  const merge = extractFunction("mergeClinicalReportSectionsWithDeterministicSource");
  const format = extractFunction("formatClinicalReportSections");
  const stubs = [
    'function buildDeterministicClinicalDraftFromStoredRecord(clientId, sessionKey, record, packet) { return { ok: true, draft: { clientId, sessionKey, sections: { scoringResult: "Skor terbaru server", normAndCutoffInterpretation: "Interpretasi terbaru", protocolValidityEvaluation: "Validitas terbaru", crossValidationTriangulation: "Triangulasi terbaru", recommendationDirection: "Opsi rekomendasi", caseConceptualization: "Formulasi otomatis", clinicalIssuesAndFollowUp: "Tindak lanjut terbaru" } } }; }'
  ].join("\n");
  const runtime = {};
  vm.runInNewContext(stubs + "\n" + extractFunction("normalizeClinicalReportSectionText") + "\n" + merge + "\n" + format + "\n" + contextFunction, runtime);
  const values = new Map([
    ["client:CLI-001", JSON.stringify({ updatedAt: "2026-12-09T10:00:00.000Z", completedSessions: ["sesi3"], submissions: { sesi3: { savedAt: "2026-12-09T10:00:00.000Z", answers: { "PHQ-9": [0,0,0,0,0,0,0,0,0] } } } })],
    ["clinical-packet:CLI-001", JSON.stringify({ clinicalReview: {} })],
    ["ai-clinical-draft:CLI-001:sesi3", JSON.stringify({ clientId: "CLI-001", sessionKey: "sesi3", provider: "google-gemini", counselorEditedSections: ["caseConceptualization"], sections: { scoringResult: "Skor lama tersimpan", caseConceptualization: "Formulasi konselor" } })],
    ["clinical-report-status:CLI-001:sesi3", JSON.stringify({ status: "draft" })]
  ]);
  const env = { ASESMEN_KV: { get: async key => values.get(key) || null } };
  const context = await runtime.readServerClinicalReportContext(env, "CLI-001", "sesi3");
  assert.equal(context.draft.sections.scoringResult, "Skor terbaru server");
  assert.equal(context.draft.sections.caseConceptualization, "Formulasi konselor");
  assert.equal(context.draft.sections.recommendationDirection, "Opsi rekomendasi");
  assert.equal(context.draft.provider, "google-gemini");
  assert.equal(context.draft.sourceSubmissionUpdatedAt, "2026-12-09T10:00:00.000Z");
});

test("final report context preserves its approved snapshot instead of silently rebuilding it", async () => {
  const contextFunction = extractFunction("readServerClinicalReportContext");
  const stubs = [
    'function buildDeterministicClinicalDraftFromStoredRecord() { throw new Error("final snapshot must remain immutable"); }',
    'function mergeDeterministicClinicalDraftWithCounselorEdits() { throw new Error("final snapshot must remain immutable"); }'
  ].join("\n");
  const runtime = {};
  vm.runInNewContext(stubs + "\n" + contextFunction, runtime);
  const values = new Map([
    ["client:CLI-001", JSON.stringify({ completedSessions: ["sesi3"], submissions: { sesi3: { answers: {} } } })],
    ["clinical-packet:CLI-001", "{}"],
    ["ai-clinical-draft:CLI-001:sesi3", JSON.stringify({ sections: { scoringResult: "Skor final disahkan" } })],
    ["clinical-report-status:CLI-001:sesi3", JSON.stringify({ status: "final" })]
  ]);
  const env = { ASESMEN_KV: { get: async key => values.get(key) || null } };
  const context = await runtime.readServerClinicalReportContext(env, "CLI-001", "sesi3");
  assert.equal(context.draft.sections.scoringResult, "Skor final disahkan");
});

test("completed assessment updates schedule deterministic regeneration beyond first completion", () => {
  const start = source.indexOf("async function handleSaveClientProgress(");
  const end = source.indexOf("\nasync function ", start + 20);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const handler = source.slice(start, end);
  assert.match(handler, /if \(completed\) \{\s*ctx\.waitUntil\(generateAutomaticDeterministicClinicalDraft/);
  assert.match(handler, /if \(isNewCompletion\) \{\s*ctx\.waitUntil\(notifyCounselorOfCompletion/);
});


test("saving and finalizing report sections cannot overwrite deterministic scoring", () => {
  const merge = extractFunction("mergeClinicalReportSectionsWithDeterministicSource");
  const format = extractFunction("formatClinicalReportSections");
  const runtime = {};
  vm.runInNewContext(extractFunction("normalizeClinicalReportSectionText") + "\n" + merge + "\n" + format, runtime);
  const merged = runtime.mergeClinicalReportSectionsWithDeterministicSource(
    { scoringResult: "Skor server terkini", caseConceptualization: "Formulasi server" },
    { scoringResult: "Skor lama dari editor", caseConceptualization: "Formulasi konselor" }
  );
  assert.equal(merged.scoringResult, "Skor server terkini");
  assert.equal(merged.caseConceptualization, "Formulasi konselor");
  const content = runtime.formatClinicalReportSections(merged);
  assert.match(content, /1\. HASIL SKORING\nSkor server terkini/);
  assert.doesNotMatch(content, /Skor lama dari editor/);
});

test("report save and finalize routes both apply deterministic-source merge", () => {
  const start = source.indexOf("async function handleUpdateClinicalReportStatus(");
  const end = source.indexOf("\nasync function ", start + 20);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const handler = source.slice(start, end);
  assert.match(handler, /const synchronizedSections = mergeClinicalReportSectionsWithDeterministicSource/);
  assert.match(handler, /const sections = mergeClinicalReportSectionsWithDeterministicSource\(baseSections/);
});


test("report snapshot prefers the durable edited sections once the DO marks it final", () => {
  const start = source.indexOf("async function handleGetReportSnapshot(");
  const end = source.indexOf("\nasync function ", start + 20);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const handler = source.slice(start, end);
  assert.match(handler, /state && state\.status === "final" && edited && edited\.sections/);
});


test("report normalizer converts literal slash-n and backslash-n markers to line breaks", () => {
  const runtime = {};
  vm.runInNewContext(extractFunction("normalizeClinicalReportSectionText"), runtime);
  const escapedNewline = String.fromCharCode(92) + "n";
  const actual = runtime.normalizeClinicalReportSectionText("Baris satu" + escapedNewline + "Baris dua/nBaris tiga");
  assert.equal(actual, ["Baris satu", "Baris dua", "Baris tiga"].join(String.fromCharCode(10)));
});


test("report editor displays seven sections in requested order and maps legacy sections by title", () => {
  const appSource = fs.readFileSync("app.js", "utf8");
  const start = appSource.indexOf("var sectionTitles = [", appSource.indexOf("function renderAiClinicalDraft"));
  const end = appSource.indexOf("sectionHost.innerHTML = \"\";", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const ui = appSource.slice(start, end);
  const labels = [
    "Hasil Skoring",
    "Rekomendasi Arah Intervensi Klinis",
    "Interpretasi Skor terhadap Norma & Batasan Klinis",
    "Evaluasi Validitas Protokol & Kualitas Respons",
    "Validitas Silang (Triangulasi Data)",
    "Formulasi Kasus (Case Conceptualization)",
    "Rumusan Masalah Klinis & Rencana Tindak Lanjut"
  ];
  let previous = -1;
  for (const label of labels) {
    const index = ui.indexOf(label);
    assert.ok(index > previous, "section order includes " + label);
    previous = index;
  }
  assert.match(ui, /aliases\.findIndex/);
});
