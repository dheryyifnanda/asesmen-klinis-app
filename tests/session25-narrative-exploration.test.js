const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const app=fs.readFileSync("app-v20261210.js","utf8"),worker=fs.readFileSync("worker.js","utf8"),html=fs.readFileSync("index.html","utf8"),sw=fs.readFileSync("sw-v11.js","utf8"),hub=fs.readFileSync("clinical-hub-bootstrap.js","utf8"),reportPdf=fs.readFileSync("integrated-assessment-report-v20261210.js","utf8");
const sandbox={window:{}};
vm.runInNewContext(["instruments.js","communication-instruments.js","cognitive-instruments.js","session16-personality-instruments.js","session17-soft-skills-instruments.js","session18-self-protection-instruments.js","session19-sleep-recovery-instruments.js","session20-grief-adaptation-instruments.js","session21-academic-occupational-instruments.js","session22-meaning-values-purpose-instruments.js","session23-digital-wellbeing-instruments.js","session24-social-welfare-instruments.js","session25-trauma-instruments.js","session25-narrative-exploration.js"].map(p=>fs.readFileSync(p,"utf8")).join("
")+"
globalThis.catalog=INSTRUMENTS;globalThis.meta=window.Session25NarrativeCatalog;globalThis.trauma=window.Session25TraumaCatalog;",sandbox);
test("ACE-IQ and MACE-52 working instruments register with per-item scales and age chronology",()=>{
 assert.equal(sandbox.trauma.sessionKey,"sesi25");assert.equal(sandbox.trauma.aceItemCount,29);assert.equal(sandbox.trauma.maceItemCount,52);
 assert.equal(sandbox.trauma.maceTranslationVerifiedAgainstS2,false);
 assert.equal(sandbox.catalog["ACE-IQ-ID-29"].items.length,29);
 assert.equal(sandbox.catalog["ACE-IQ-ID-29"].itemScales.length,29);
 assert.equal(sandbox.catalog["MACE-52-WORKING-ID"].items.length,52);
 const api=sandbox.window.InstrumentScoring;
 const ace=Array(29).fill(0);
 assert.equal(api.validateAnswers("ACE-IQ-ID-29",ace).ok,true);
 const mace=Array.from({length:52},()=>[]);
 assert.equal(api.validateAnswers("MACE-52-WORKING-ID",mace).ok,true);
 mace[0]=[1,18];assert.equal(api.validateAnswers("MACE-52-WORKING-ID",mace).ok,true);
 mace[0]=[0];assert.equal(api.validateAnswers("MACE-52-WORKING-ID",mace).ok,false);
 mace[0]=[1,1];assert.equal(api.validateAnswers("MACE-52-WORKING-ID",mace).ok,false);
});
test("Sesi 25 registers original narrative forms without numeric scoring",()=>{assert.equal(sandbox.meta.sessionKey,"sesi25");assert.equal(sandbox.meta.ageMinimum,18);assert.equal(sandbox.meta.itemCount,12);assert.equal(sandbox.meta.standardized,false);assert.equal(sandbox.meta.numericScoring,false);assert.equal(sandbox.catalog["SCT-EKSPLORASI-08"].items.length,8);assert.equal(sandbox.catalog["NARASI-TEMATIK-04"].items.length,4);});
test("free-text validation accepts voluntary skips and rejects invalid or oversized answers",()=>{const api=sandbox.window.InstrumentScoring,id="SCT-EKSPLORASI-08",valid=["Refleksi",...Array(7).fill("")];assert.equal(api.validateAnswers(id,valid).ok,true);assert.equal(api.validateAnswers(id,Array(8).fill("x".repeat(2001))).ok,false);assert.equal(api.validateAnswers(id,[1,2,3,4,5,6,7,8]).ok,false);const scored=api.scoreInstrument(id,valid).score;assert.equal(scored.numericScoreAvailable,false);assert.equal(scored.skippedCount,7);});
test("Sesi 25 is registered in the app queue as twelve free-text items",()=>{const start=app.indexOf("const SESSION_CONFIG = {"),end=app.indexOf("
};",start),box={};vm.runInNewContext(app.slice(start,end+3)+"
globalThis.config=SESSION_CONFIG;globalThis.keys=Object.keys(SESSION_CONFIG);",box);assert.equal(box.keys.length,25);assert.deepEqual(Array.from(box.config.sesi25.instruments),["ACE-IQ-ID-29","MACE-52-WORKING-ID","SCT-EKSPLORASI-08","NARASI-TEMATIK-04"]);const qs=app.indexOf("function buildQuestionQueue(sessionKey) {"),qe=app.indexOf("
function renderCurrentQuestion()",qs),q={SESSION_CONFIG:box.config,SESSION_KEYS:Array.from(box.keys),INSTRUMENTS:sandbox.catalog,state:{meta:{activeSessionKey:"sesi25"},queueSessionKey:"",selectedIds:[],timingByInstrument:{},answers:{},bullyingContextAnswers:[],queue:[],currentIndex:0}};vm.runInNewContext(app.slice(qs,qe),q);q.buildQuestionQueue("sesi25");assert.equal(q.state.queue.length,93);assert.equal(q.state.queue.filter(x=>x.kind==="standard").length,29);assert.equal(q.state.queue.filter(x=>x.kind==="age-chronology").length,52);assert.equal(q.state.queue.filter(x=>x.kind==="free-text").length,12);});
test("Worker validates narrative arrays and permits voluntary blank answers",()=>{const start=worker.indexOf("function validateSessionSubmission("),end=worker.indexOf("
async function readClientGeminiConsent",start),box={};vm.runInNewContext(worker.slice(start,end)+"
globalThis.validate=validateSessionSubmission;",box);const answers={"ACE-IQ-ID-29":Array(29).fill(0),"MACE-52-WORKING-ID":Array.from({length:52},()=>[]),"SCT-EKSPLORASI-08":Array(8).fill(""),"NARASI-TEMATIK-04":Array(4).fill("cerita singkat")};assert.equal(box.validate("sesi25",{sessionKey:"sesi25",answers},true).ok,true);assert.equal(box.validate("sesi25",{sessionKey:"sesi25",answers:Object.assign({},answers,{"SCT-EKSPLORASI-08":Array(7).fill("")})},true).ok,false);assert.equal(box.validate("sesi25",{sessionKey:"sesi25",answers:Object.assign({},answers,{"SCT-EKSPLORASI-08":Array(8).fill("x".repeat(2001))})},true).ok,false);assert.equal(box.validate("sesi24",{sessionKey:"sesi25",answers},true).ok,false);
 const invalidAge=Object.assign({},answers,{"MACE-52-WORKING-ID":Array.from({length:52},(_,i)=>i===0?[19]:[])});assert.equal(box.validate("sesi25",{sessionKey:"sesi25",answers:invalidAge},true).ok,false);});
test("Worker scoring stores qualitative metadata without numeric totals",()=>{const start=worker.indexOf("function calculateServerClinicalScores("),end=worker.indexOf("
function mergeDeterministicClinicalDraftWithCounselorEdits",start),box={};vm.runInNewContext(worker.slice(start,end)+"
globalThis.calculate=calculateServerClinicalScores;",box);const r=box.calculate("sesi25",{"SCT-EKSPLORASI-08":["Refleksi",...Array(7).fill("")],"NARASI-TEMATIK-04":Array(4).fill("Cerita")});assert.equal(r["SCT-EKSPLORASI-08"].answeredCount,1);assert.equal(r["SCT-EKSPLORASI-08"].skippedCount,7);assert.equal(r["SCT-EKSPLORASI-08"].numericScoreAvailable,false);assert.equal(r["SCT-EKSPLORASI-08"].total,undefined);
 const full=box.calculate("sesi25",{"ACE-IQ-ID-29":Array(29).fill(0),"MACE-52-WORKING-ID":Array.from({length:52},(_,i)=>i===0?[7,8]:[])});assert.equal(full["ACE-IQ-ID-29"].numericScoreAvailable,false);assert.equal(full["MACE-52-WORKING-ID"].markedItemCount,1);assert.equal(full["MACE-52-WORKING-ID"].numericScoreAvailable,false);});
test("Sesi 25 is in worker access, draft queue and PWA shell",()=>{assert.match(worker,/QUESTIONNAIRE_SESSION_KEYS[\s\S]*?"sesi25"/);assert.match(hub,/Array\.from\(\{ length: 25 \}/);assert.match(html,/session25-trauma-instruments\.js\?v=20261214-sesi25-integration-v1/);assert.match(sw,/session25-trauma-instruments\.js\?v=20261214-sesi25-integration-v1/);assert.match(html,/session25-narrative-exploration\.js\?v=20261214-sesi25-v2/);assert.match(sw,/asesmen-klinis-shell-v56-sesi25-trauma-instruments-v1-/);});

test("integrated PDF includes saved free-text results from Sesi 25",()=>{
 const start=reportPdf.indexOf("function legacyInstrumentRows(record)"),end=reportPdf.indexOf("
  function newAssessmentRows",start);
 assert.ok(start>=0&&end>start,"PDF legacy instrument mapper must exist");
 const box={SESSION_CONFIG:{sesi25:{instruments:["SCT-EKSPLORASI-08"]}},INSTRUMENTS:{"SCT-EKSPLORASI-08":{type:"free-text",items:Array(8).fill("item"),maxLength:2000,shortName:"SCT eksploratif",score:answers=>({display:"Jawaban naratif: 2 dari 8 butir diisi; 6 dilewati",level:"Analisis kualitatif"})}},esc:value=>String(value),fmtDate:()=> "14 Desember 2026"};
 vm.runInNewContext(reportPdf.slice(start,end)+"
globalThis.rows=legacyInstrumentRows({questionnaires:{sesi25:{completed:true,answers:{\"SCT-EKSPLORASI-08\":[\"jawaban 1\",\"jawaban 2\",\"\",\"\",\"\",\"\",\"\",\"\"]},savedAt:\"2026-12-14\"}}});",box);
 assert.equal(box.rows.length,1);
 assert.match(box.rows[0][2],/2 dari 8/);
 assert.match(box.rows[0][1],/SESI25/);
});
