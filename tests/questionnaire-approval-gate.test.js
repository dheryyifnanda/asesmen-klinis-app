const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const worker=fs.readFileSync("worker.js","utf8");
const clinicalPage=fs.readFileSync("assessment.html","utf8");
const hivPage=fs.readFileSync("hiv-assessment.html","utf8");
const clinicalDashboard=fs.readFileSync("clinical-assessment-dashboard.js","utf8");
const hivDashboard=fs.readFileSync("hiv-psychosocial-dashboard.js","utf8");
const sw=fs.readFileSync("sw.js","utf8");
const index=fs.readFileSync("index.html","utf8");

test("clinical two-session intake and K1 remain fail-closed while K2 is independently available",()=>{
 const gate=worker.indexOf("const archivedQuestionnaireRead");
 const routes=worker.indexOf('if (url.pathname === "/api/clinical-assessment/results"');
 assert.ok(gate>=0&&routes>gate);
 assert.match(worker,/pausedQuestionnaireApi && !archivedQuestionnaireRead/);
 assert.match(worker,/instrument !== "K2"/);
 assert.match(worker,/K1 tetap menunggu protokol tindak lanjut manusia/);
 assert.match(worker,/hivPsychosocialApi\.createLink/);
 assert.match(worker,/hivPsychosocialApi\.claim/);
 assert.match(worker,/hivPsychosocialApi\.get/);
 assert.match(worker,/hivPsychosocialApi\.save/);
 assert.doesNotMatch(worker,/if \(url\.pathname === "\/api\/clinical-assessment\/link" && request\.method === "POST"\) return handleCreateClinicalAssessmentLink/);
});

test("historical archive reads and authorized examiner reviews remain routed",()=>{
 assert.match(worker,/url\.pathname === "\/api\/clinical-assessment\/results" && request\.method === "GET"/);
 assert.match(worker,/url\.pathname === "\/api\/clinical-assessment\/review" && request\.method === "POST"/);
 assert.match(worker,/url\.pathname === "\/api\/hiv-psychosocial\/results" && request\.method === "GET"/);
 assert.match(worker,/url\.pathname === "\/api\/hiv-psychosocial\/review" && request\.method === "POST"/);
});

test("legacy client session writes remain blocked even with counselor access",()=>{
 const fn=worker.slice(worker.indexOf("async function handleSaveClientProgress"),worker.indexOf("async function handleGetClientPsychologicalSummary"));
 assert.match(fn,/containsQuestionnairePayload/);
 assert.match(fn,/body\.submission !== null && body\.submission !== undefined/);
 assert.match(fn,/body\.lgbtqHivAwareness !== undefined/);
 assert.match(fn,/disabled:true[\s\S]*?},410\)/);
});

test("K2 respondent form is restored while the separate clinical two-session page remains paused",()=>{
 assert.match(clinicalPage,/PENGISIAN DINONAKTIFKAN/);
 assert.match(hivPage,/id="consent-panel"/);
 assert.match(hivPage,/id="quiz-panel"/);
 assert.match(hivPage,/hiv-psychosocial-client\.js\?v=20261211-k2-intake-restore1/);
 assert.match(worker,/clinical-assessment-client\.js/);
 assert.doesNotMatch(worker,/hiv-psychosocial-client\.js.*status:410/);
});

test("dashboards issue only K2 links and retain archive review",()=>{
 assert.match(clinicalDashboard,/SESI AKTIF/);
 assert.doesNotMatch(clinicalDashboard,/\/api\/clinical-assessment\/link|issueLink\(/);
 assert.match(clinicalDashboard,/clinical-assessment\/results/);
 assert.match(clinicalDashboard,/clinical-assessment\/review/);
 assert.match(hivDashboard,/\/api\/hiv-psychosocial\/link/);
 assert.match(hivDashboard,/instrument:"K2"/);
 assert.match(hivDashboard,/K1 — ODHIV tetap berstatus sesi aktif/);
 assert.match(hivDashboard,/hiv-psychosocial-results-ui/);
});

test("PWA pre-caches the K2 respondent module but not the blocked clinical client module or QR library",()=>{
 assert.match(sw,/asesmen-klinis-shell-v10-/);
 assert.match(sw,/hiv-psychosocial-client\.js\?v=20261211-k2-intake-restore1/);
 assert.doesNotMatch(sw,/clinical-assessment-client\.js|qrcodejs\.js/);
 assert.match(sw,/jurnal\.html/);
 assert.match(index,/client-journaling-v20261210\.js/);
 assert.doesNotMatch(index,/qrcodejs\.js/);
});

test("Jurnaling Klien API remains available",()=>{
 assert.match(worker,/\["\/api\/journal\/30days","\/api\/journal\/30days\/feedback","\/api\/journal\/30days\/signal"\]/);
 assert.match(worker,/async function handleClientJournal30\(/);
});
