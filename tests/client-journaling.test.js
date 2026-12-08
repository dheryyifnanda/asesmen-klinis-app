const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const js=fs.readFileSync("client-journaling.js","utf8"),html=fs.readFileSync("jurnal.html","utf8"),dash=fs.readFileSync("dashboard-ui.js","utf8"),worker=fs.readFileSync("worker.js","utf8");
test("journaling module has valid JavaScript syntax",()=>{assert.doesNotThrow(()=>new Function(js))});
test("jurnaling panel is included in Alat Test Psikologi",()=>{assert.match(dash,/id:"psych-tests"[\s\S]*?nodes:\[sessionTools,journalPanel\]/);assert.match(dash,/createExaminerPanel\(\)/)});
test("client link uses existing share token and device claim",()=>{assert.match(js,/X-Client-Share-Token/);assert.match(js,/X-Client-Device-ID/);assert.match(js,/\/api\/client-access\/claim/)});
test("journal API endpoints are routed and protected",()=>{assert.match(worker,/\/api\/journal\/30days/);assert.match(worker,/authorizeClientRequest/);});
test("standalone client journal does not load questionnaire app",()=>{assert.match(html,/client-journal-root/);assert.doesNotMatch(html,/app\.js/)});
test("PDF report includes a 30-day SVG trend visualization",()=>{assert.match(js,/Grafik tren harian/);assert.match(js,/polyline/)});
