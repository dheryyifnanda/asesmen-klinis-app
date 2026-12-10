const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const worker=fs.readFileSync("worker.js","utf8");
const clinicalPage=fs.readFileSync("assessment.html","utf8");
const hivPage=fs.readFileSync("hiv-assessment.html","utf8");
const clinicalDashboard=fs.readFileSync("clinical-assessment-dashboard.js","utf8");
const hivDashboard=fs.readFileSync("hiv-psychosocial-dashboard.js","utf8");
const sw=fs.readFileSync("sw.js","utf8");
const index=fs.readFileSync("index.html","utf8");

test("all unapproved clinical and HIV questionnaire intake APIs fail closed before route handlers",()=>{
 const gate=worker.indexOf("const archivedQuestionnaireRead");
 const routes=worker.indexOf('if (url.pathname === "/api/clinical-assessment/results"');
 assert.ok(gate>=0&&routes>gate);
 assert.match(worker,/pausedQuestionnaireApi && !archivedQuestionnaireRead/);
 assert.match(worker,/},410\);/);
 assert.doesNotMatch(worker,/if \(url\.pathname === "\/api\/clinical-assessment\/link" && request\.method === "POST"\) return handleCreateClinicalAssessmentLink/);
 assert.doesNotMatch(worker,/if \(url\.pathname === "\/api\/hiv-psychosocial\/link" && request\.method === "POST"\) return hivPsychosocialApi\.createLink/);
});

test("historical archive reads and authorized examiner reviews remain routed",()=>{
 assert.match(worker,/url\.pathname === "\/api\/clinical-assessment\/results" && request\.method === "GET"/);
 assert.match(worker,/url\.pathname === "\/api\/clinical-assessment\/review" && request\.method === "POST"/);
 assert.match(worker,/url\.pathname === "\/api\/hiv-psychosocial\/results" && request\.method === "GET"/);
 assert.match(worker,/url\.pathname === "\/api\/hiv-psychosocial\/review" && request\.method === "POST"/);
});

test("client session writes cannot save questionnaire submissions even with counselor access",()=>{
 const fn=worker.slice(worker.indexOf("async function handleSaveClientProgress"),worker.indexOf("async function handleGetClientPsychologicalSummary"));
 assert.match(fn,/containsQuestionnairePayload/);
 assert.match(fn,/body\.submission !== null && body\.submission !== undefined/);
 assert.match(fn,/body\.lgbtqAffirmative !== undefined/);
 assert.match(fn,/body\.lgbtqHivAwareness !== undefined/);
 assert.match(fn,/disabled:true[\s\S]*?},410\)/);
});

test("client-facing questionnaire pages contain only pause notices and no questionnaire scripts",()=>{
 assert.match(clinicalPage,/PENGISIAN DINONAKTIFKAN/);
 assert.match(hivPage,/PENGISIAN DINONAKTIFKAN/);
 assert.doesNotMatch(clinicalPage,/clinical-assessment-client\.js|id="participant-name"/);
 assert.doesNotMatch(hivPage,/hiv-psychosocial-client\.js|id="consent-panel"/);
 assert.match(worker,/clinical-assessment-client\.js/);
 assert.match(worker,/hiv-psychosocial-client\.js/);
});

test("dashboards cannot create new assessment links but retain archive views",()=>{
 assert.match(clinicalDashboard,/PENGISIAN DIJEDA/);
 assert.doesNotMatch(clinicalDashboard,/\/api\/clinical-assessment\/link|issueLink\(/);
 assert.match(clinicalDashboard,/clinical-assessment\/results/);
 assert.match(clinicalDashboard,/clinical-assessment\/review/);
 assert.match(hivDashboard,/PENGISIAN DIJEDA/);
 assert.doesNotMatch(hivDashboard,/\/api\/hiv-psychosocial\/link|Buat Tautan K2/);
 assert.match(hivDashboard,/hiv-psychosocial-results-ui/);
});

test("PWA no longer pre-caches questionnaire client modules and keeps the journal shell",()=>{
 assert.match(sw,/asesmen-klinis-shell-v10-/);
 assert.doesNotMatch(sw,/clinical-assessment-client\.js|hiv-psychosocial-client\.js|qrcodejs\.js/);
 assert.match(sw,/jurnal\.html/);
 assert.match(index,/client-journaling-v20261210\.js/);
 assert.doesNotMatch(index,/qrcodejs\.js/);
});

test("Jurnaling Klien API remains available after questionnaire shutdown",()=>{
 assert.match(worker,/\["\/api\/journal\/30days","\/api\/journal\/30days\/feedback","\/api\/journal\/30days\/signal"\]/);
 assert.match(worker,/async function handleClientJournal30\(/);
});
