const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const schemaSource = fs.readFileSync("clinical-assessment-schema.js","utf8");
const scoringSource = fs.readFileSync("clinical-assessment-scoring.js","utf8");
const worker = fs.readFileSync("worker.js","utf8");
const client = fs.readFileSync("clinical-assessment-client.js","utf8");
const clientHtml = fs.readFileSync("assessment.html","utf8");
const dashboard = fs.readFileSync("clinical-assessment-dashboard.js","utf8");
const dashboardUi = fs.readFileSync("dashboard-ui.js","utf8");
const recoveryUi = fs.readFileSync("dashboard-recovery.js","utf8");
const indexHtml = fs.readFileSync("index.html","utf8");
const sw = fs.readFileSync("sw.js","utf8");

function loadAssessmentLogic() {
  const context = {};
  const schemaCode = schemaSource.replace(/^export\s+/gm,"") +
    "\nglobalThis.QUESTIONNAIRE_SCHEMA = QUESTIONNAIRE_SCHEMA;" +
    "\nglobalThis.getClinicalAssessmentRequiredItemIds = getClinicalAssessmentRequiredItemIds;" +
    "\nglobalThis.getClinicalAssessmentSessionsForAge = getClinicalAssessmentSessionsForAge;";
  vm.runInNewContext(schemaCode,context);
  const scoringCode = scoringSource
    .replace(/^import .*;\s*/gm,"")
    .replace(/\bexport\s+function\s+/g,"function ") +
    "\nglobalThis.scoreClinicalAssessment = scoreClinicalAssessment;";
  vm.runInNewContext(scoringCode,context);
  return context;
}

test("age-gated clinical assessment schema returns the documented sessions", () => {
  const logic = loadAssessmentLogic();
  const childIds = logic.getClinicalAssessmentRequiredItemIds(17);
  const adultIds = logic.getClinicalAssessmentRequiredItemIds(18);
  assert.equal(logic.getClinicalAssessmentSessionsForAge(17).length,1);
  assert.equal(logic.getClinicalAssessmentSessionsForAge(18).length,2);
  assert.equal(childIds.length,16);
  assert.equal(adultIds.length,67);
  assert.equal(logic.getClinicalAssessmentSessionsForAge(50).length,2);
  assert.equal(logic.getClinicalAssessmentSessionsForAge(51).length,0);
});

test("deterministic scoring applies reverse scoring and critical safety follow-up", () => {
  const logic = loadAssessmentLogic();
  const allIds = logic.getClinicalAssessmentRequiredItemIds(28);
  const answers = Object.fromEntries(allIds.map(id => [id,0]));
  answers.PA_02 = 0; // Reverse item: 0 becomes an effective score of 3.
  answers.PA_04 = 3; // Neutralize the second reverse-scored parenting item.\n  answers.PA_06 = 3; // Neutralize the third reverse-scored parenting item.
  answers.SI_02 = 1; // Any non-zero response to a critical item is flagged for follow-up.
  const result = logic.scoreClinicalAssessment(answers,{clientName:"Klien Uji",clientAge:28,safeModeActive:false});
  assert.equal(result.sessions.length,2);
  const parenting = result.sessions[0].domains.find(domain => domain.domainId === "pola_asuh_orangtua");
  assert.equal(parenting.rawSum,3);
  assert.ok(result.alerts.some(alert => alert.domainId === "risiko_keamanan_diri" && alert.severity === "kritis"));
  assert.equal(result.safetyPriority,true);
  const childResult = logic.scoreClinicalAssessment(
    Object.fromEntries(logic.getClinicalAssessmentRequiredItemIds(17).map(id => [id,0])),
    {clientName:"Klien Anak Uji",clientAge:17,safeModeActive:false}
  );
  assert.equal(childResult.sessions.length,1);
});

test("new secure two-session endpoints are distinct from retired legacy questionnaire routes", () => {
  assert.match(worker,/\/api\/clinical-assessment\/link/);
  assert.match(worker,/\/api\/clinical-assessment\/claim/);
  assert.match(worker,/\/api\/clinical-assessment\/results/);
  assert.match(worker,/\/api\/clinical-assessment\/review/);
  assert.match(worker,/handleCreateClinicalAssessmentLink/);
  assert.match(worker,/handleClaimClinicalAssessmentAccess/);
  assert.match(worker,/handleSaveClinicalAssessmentReview/);
  assert.match(worker,/getClinicalAssessmentRequiredItemIds\(clientAge\)/);
  assert.match(worker,/clinical-assessment-link:/);
  assert.match(worker,/X-Clinical-Assessment-Token/);
  assert.match(worker,/clinical-assessment:\"/);
  assert.match(worker,/Seluruh kuisioner sedang dinonaktifkan untuk penggantian/);
  assert.match(worker,/Jurnaling Klien tetap tersedia/);
});

test("client questionnaire enforces informed consent, age-specific items, Safe Mode and server persistence", () => {
  assert.match(client,/getClinicalAssessmentSessionsForAge/);
  assert.match(client,/getClinicalAssessmentRequiredItemIds/);
  assert.match(client,/guardianConsent/);
  assert.match(client,/childAssent/);
  assert.match(client,/Aktifkan Safe Mode/);
  assert.match(client,/api\("\/api\/clinical-assessment"/);
  assert.match(client,/api\("\/api\/clinical-assessment\/claim"/);
  assert.match(clientHtml,/id="participant-name"/);
  assert.match(clientHtml,/id="privacy-consent"/);
  assert.match(clientHtml,/id="participant-age"[^>]*max="50"/);
  assert.match(clientHtml,/clinical-assessment-client\.js/);
});

test("counselor dashboard creates independent links and shows reviewable assessment results", () => {
  assert.match(dashboard,/clinical-assessment\/link/);
  assert.match(dashboard,/clinical-assessment\/results/);
  assert.match(dashboard,/clinical-assessment\/review/);
  assert.match(dashboard,/Simpan & Tandai Ditinjau/);
  assert.match(dashboardUi,/1\. Kuesioner/);
  assert.match(dashboardUi,/2\. Jurnaling Klien/);
  assert.match(recoveryUi,/1\. Kuesioner/);
  assert.match(recoveryUi,/2\. Jurnaling Klien/);
  assert.match(indexHtml,/clinical-assessment-dashboard\.js/);
  assert.match(sw,/\/assessment\.html/);
  assert.match(dashboardUi,/mountExaminer/);
});
