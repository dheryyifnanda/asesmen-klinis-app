const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const app=fs.readFileSync("app.js","utf8"),bundle=fs.readFileSync("app-v20261210.js","utf8"),worker=fs.readFileSync("worker.js","utf8"),html=fs.readFileSync("index.html","utf8"),sw=fs.readFileSync("sw-v11.js","utf8");
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync("instruments.js","utf8")+"\n"+fs.readFileSync("session25-lpt36.js","utf8")+"\nglobalThis.catalog=INSTRUMENTS;globalThis.meta=window.Session25Lpt36Catalog;",sandbox);
const id="LPT-36",instrument=sandbox.catalog[id],meta=sandbox.meta;
test("LPT-36 registers 36 original items across 18 adult domains",()=>{
 assert.equal(meta.sessionKey,"sesi25");assert.equal(meta.ageMinimum,18);assert.equal(meta.itemCount,36);assert.equal(meta.domainCount,18);
 assert.equal(meta.standardized,false);assert.equal(meta.validated,false);assert.equal(meta.numericScoring,false);
 assert.equal(instrument.items.length,36);assert.equal(instrument.itemScales.length,36);
 assert.equal(instrument.items.every(x=>typeof x==="string"&&x.length>0),true);
 assert.equal(new Set(instrument.items.map(x=>x.normalize("NFKC").trim().toLowerCase())).size,36);
});
test("LPT-36 permits explicit nonresponse and reports only descriptive distributions",()=>{
 const answers=Array.from({length:36},(_,i)=>i===0?-1:i%5);
 assert.equal(sandbox.window.InstrumentScoring.validateAnswers(id,answers).ok,true);
 const result=sandbox.window.InstrumentScoring.scoreInstrument(id,answers).score;
 assert.equal(result.total,null);assert.equal(result.numericScoreAvailable,false);assert.equal(result.answeredCount,35);assert.equal(result.skippedCount,1);
 assert.equal(result.domainSummaries.length,18);assert.equal(result.responseDistribution.reduce((a,b)=>a+b,0),35);
 assert.match(result.interpretationNote,/belum menjalani telaah ahli/);
});
test("LPT-36 rejects out-of-range and incomplete final answers",()=>{
 const api=sandbox.window.InstrumentScoring;
 assert.equal(api.validateAnswers(id,Array(36).fill(5)).ok,false);
 assert.equal(api.validateAnswers(id,Array(35).fill(1)).ok,false);
 assert.equal(api.validateAnswers(id,Array(36).fill(-1)).ok,true);
});
test("LPT-36 is integrated only into existing Sesi 25 and does not create a new session",()=>{
 const start=app.indexOf("const SESSION_CONFIG = {"),end=app.indexOf("\n};",start),box={};
 vm.runInNewContext(app.slice(start,end+3)+"\nglobalThis.config=SESSION_CONFIG;globalThis.keys=Object.keys(SESSION_CONFIG);",box);
 assert.equal(box.keys.length,25);assert.equal(box.config.sesi25.instruments.includes(id),true);
 assert.equal(box.config.sesi25.instruments.filter(x=>x===id).length,1);
 assert.equal(bundle,app,"production bundle must match canonical app source");
});
test("Worker validates all LPT-36 answers, including voluntary skips",()=>{
 const start=worker.indexOf("function validateSessionSubmission("),end=worker.indexOf("\nasync function readClientGeminiConsent",start),box={};
 vm.runInNewContext(worker.slice(start,end)+"\nglobalThis.validate=validateSessionSubmission;",box);
 const answers={ "ACE-IQ-ID-29":Array(29).fill(0),"MACE-52-WORKING-ID":Array.from({length:52},()=>[0]),
  "CECAQ-ID-WORKING":Array(68).fill(1),"TAT-ADMIN-20":Array(20).fill(""),"SSCT-SACKS-60-ID":Array(60).fill(""),
  "SCT-EKSPLORASI-08":Array(8).fill(""),"NARASI-TEMATIK-04":Array(4).fill(""),"LPT-36":Array(36).fill(-1)};
 assert.equal(box.validate("sesi25",{sessionKey:"sesi25",answers},true).ok,true);
 answers["LPT-36"][0]=5;assert.equal(box.validate("sesi25",{sessionKey:"sesi25",answers},true).ok,false);
});
test("Worker recomputes descriptive LPT-36 response distributions without a clinical total",()=>{
 const start=worker.indexOf("function calculateServerClinicalScores("),end=worker.indexOf("\nfunction mergeDeterministicClinicalDraftWithCounselorEdits",start),box={};
 vm.runInNewContext(worker.slice(start,end)+"\nglobalThis.calculate=calculateServerClinicalScores;",box);
 const r=box.calculate("sesi25",{"LPT-36":Array.from({length:36},(_,i)=>i%5)});
 assert.equal(r["LPT-36"].numericScoreAvailable,false);assert.equal(r["LPT-36"].total,undefined);
 assert.equal(r["LPT-36"].answeredCount,36);assert.equal(r["LPT-36"].domainSummaries.length,18);
});
test("production HTML and service worker load the new LPT-36 asset",()=>{
 assert.match(html,/session25-lpt36\.js\?v=20261215-lpt36-v1/);
 assert.match(sw,/session25-lpt36\.js\?v=20261215-lpt36-v1/);
});
