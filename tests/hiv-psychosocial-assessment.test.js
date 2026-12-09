const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const coreSource = fs.readFileSync("hiv-psychosocial-core.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(coreSource, sandbox);
const core = sandbox.window.HivPsychosocial;

function completeK1(overrides = {}) {
  return Object.assign({
    q01: "positif",
    q02: "lebih_3_tahun",
    q03: ["lsl"],
    q04: "rutin",
    q05: "0",
    q06: ["tidak_ada"],
    q07: "tersupresi",
    q08: "tidak_aktif",
    q09: "selalu",
    q10: "tidak_relevan",
    q11: "tidak",
    q12: 4,
    q13: 4,
    q14: 4,
    q15: 4,
    q16: 4,
    q17: 1,
    q18: ["menerima"],
    q19: { q19a: 0, q19b: 0, q19c: 0, q19d: 0, q19e: 0 },
    q20: "menerima",
    q21: ["keluarga"]
  }, overrides);
}

test("K1 contains 21 questionnaire pages and treats q19a-e as one grouped item", () => {
  assert.equal(core.QUESTIONS.K1.length, 21);
  assert.equal(core.QUESTIONS.K1[17].id, "q18");
  assert.equal(core.QUESTIONS.K1[18].id, "q19");
  assert.deepEqual(Array.from(core.QUESTIONS.K1[18].rows, row => row[0]), ["q19a","q19b","q19c","q19d","q19e"]);
  assert.equal(core.QUESTIONS.K1[20].id, "q21");
});

test("K2 contains 24 statements divided into four six-item dimensions", () => {
  assert.equal(core.QUESTIONS.K2.length, 24);
  assert.equal(
    core.QUESTIONS.K2.filter(item => item.reverse).map(item => item.no).join(","),
    "2,4,6,8,10,12,14,16,18,20,22,24"
  );
  assert.deepEqual(
    core.QUESTIONS.K2.filter(item => item.section === "Pengetahuan Dasar HIV").length,
    6
  );
  assert.deepEqual(
    core.QUESTIONS.K2.filter(item => item.section === "Literasi Pengobatan ARV").length,
    6
  );
  assert.deepEqual(
    core.QUESTIONS.K2.filter(item => item.section === "Stigma Sosial terhadap ODHIV").length,
    6
  );
  assert.deepEqual(
    core.QUESTIONS.K2.filter(item => item.section === "Sikap terhadap Komunitas LGBTQ+").length,
    6
  );
});

test("K1 applies q17 reverse scoring, ARV mapping, sexual protection and q19 distress scoring", () => {
  const score = core.score("K1", completeK1());
  assert.equal(score.answeredCount, 21);
  assert.equal(score.complete, true);
  assert.equal(score.dimensions[0].score, 9);
  assert.equal(score.dimensions[1].score, 3);
  assert.equal(score.dimensions[2].score, 24);
  assert.equal(score.dimensions[3].score, 0);
  assert.equal(score.total.score, 18);
  assert.equal(score.flags.length, 0);
});

test("K1 q19e positive response sets a safety flag even when the q19 group is incomplete", () => {
  const answers = completeK1({ q19: { q19e: 2 } });
  const score = core.score("K1", answers);
  assert.equal(score.dimensions[3].score, null);
  assert.equal(score.total.score, null);
  assert.equal(score.answeredCount, 20);
  assert.equal(score.complete, false);
  assert.equal(score.safetyStatus, "perlu_tinjauan_langsung");
  assert.equal(score.flags[0].id, "suicide_risk_protocol");
  assert.equal(score.flags[0].severity, "CRITICAL");
  const report = core.buildSections("K1", answers, "CLI-TEST", score);
  assert.match(report.validitasProtokol, /20\/21/);
  assert.match(report.rencanaTindakLanjut, /PRIORITAS KESELAMATAN/);
  assert.match(report.rencanaTindakLanjut, /bukan diagnosis/);
});

test("K1 raises ARV and untreated STI flags from their respective responses", () => {
  const score = core.score("K1", completeK1({
    q04: "putus_obat",
    q11: "belum_diperiksa",
    q19: { q19a: 0, q19b: 0, q19c: 0, q19d: 0, q19e: 0 }
  }));
  assert.equal(
    score.flags.map(flag => flag.id).join(","),
    "arv_pdp_referral,sti_medical_consult"
  );
});

test("K2 reverses every even-numbered item and applies the 24-96 total bands", () => {
  const favorableAnswers = {};
  for (let n = 1; n <= 24; n++) favorableAnswers["k2_" + String(n).padStart(2,"0")] = n % 2 ? 4 : 1;
  const favorable = core.score("K2", favorableAnswers);
  assert.equal(favorable.answeredCount, 24);
  assert.equal(favorable.complete, true);
  assert.deepEqual(Array.from(favorable.dimensions, d => d.score), [24,24,24,24]);
  assert.equal(favorable.total.score, 96);
  assert.match(favorable.total.category, /tinggi/i);

  const rawAgree = {};
  for (let n = 1; n <= 24; n++) rawAgree["k2_" + String(n).padStart(2,"0")] = 4;
  const reversed = core.score("K2", rawAgree);
  assert.deepEqual(Array.from(reversed.dimensions, d => d.score), [15,15,15,15]);
  assert.equal(reversed.total.score, 60);
  assert.equal(reversed.total.category, "Sedang");
});

test("incomplete K1 and K2 domains stay unscored instead of treating missing answers as negative", () => {
  const k1 = core.score("K1", { q19: { q19e: 0 } });
  assert.equal(k1.answeredCount, 0);
  assert.equal(k1.complete, false);
  assert.equal(k1.dimensions[2].score, null);
  assert.equal(k1.dimensions[3].score, null);
  assert.equal(k1.total.score, null);
  assert.equal(k1.safetyStatus, "tidak_ada_pemicu_dari_item_ini");

  const k2 = core.score("K2", { k2_01: 4, k2_02: 1 });
  assert.equal(k2.answeredCount, 2);
  assert.equal(k2.dimensions[0].score, null);
  assert.equal(k2.total.score, null);
});

test("both instruments build the seven independently editable report sections including SOAP", () => {
  const required = [
    "hasilSkoring",
    "interpretasiNorma",
    "validitasProtokol",
    "validitasSilang",
    "formulasiKasus",
    "rencanaTindakLanjut",
    "observasiSOAP"
  ];
  for (const instrument of ["K1","K2"]) {
    const report = core.buildSections(instrument, {}, "CLI-TEST");
    assert.deepEqual(Object.keys(report), required);
    assert.ok(required.every(key => typeof report[key] === "string" && report[key].length > 0));
  }
});


test("K1 report generates response-linked intervention guidance and an honest SOAP draft", () => {
  const answers = completeK1({
    q04: "putus_obat",
    q11: "belum_diperiksa",
    q12: 4, q13: 4, q14: 4, q15: 4, q16: 4, q17: 1,
    q19: { q19a: 3, q19b: 2, q19c: 2, q19d: 2, q19e: 1 },
    q20: "sulit_menerima",
    q21: ["tidak_ada"]
  });
  const scoring = core.score("K1", answers);
  const report = core.buildSections("K1", answers, "CLI-TEST", scoring);
  assert.match(report.hasilSkoring, /Skor total/);
  assert.match(report.rencanaTindakLanjut, /PRIORITAS KESELAMATAN/);
  assert.match(report.rencanaTindakLanjut, /layanan PDP/);
  assert.match(report.rencanaTindakLanjut, /konsultasi medis/);
  assert.match(report.rencanaTindakLanjut, /sumber dukungan yang aman/);
  assert.match(report.observasiSOAP, /S — SUBJEKTIF/);
  assert.match(report.observasiSOAP, /O — OBJEKTIF/);
  assert.match(report.observasiSOAP, /Belum tersedia dari kuesioner mandiri/);
  assert.match(report.observasiSOAP, /A — ASESMEN/);
  assert.match(report.observasiSOAP, /P — RENCANA/);
});

test("K2 report gives dimension-specific psychoeducation without calling it a clinical diagnosis", () => {
  const answers = {};
  for (let n = 1; n <= 24; n++) {
    const favorable = n <= 6 ? (n % 2 ? 1 : 4) : (n % 2 ? 4 : 1);
    answers["k2_" + String(n).padStart(2, "0")] = favorable;
  }
  const report = core.buildSections("K2", answers, "CLI-TEST");
  assert.match(report.rencanaTindakLanjut, /Pengetahuan Dasar HIV/);
  assert.match(report.rencanaTindakLanjut, /edukasi dasar/);
  assert.match(report.observasiSOAP, /A — ANALISIS DESKRIPTIF/);
  assert.match(report.observasiSOAP, /bukan karakteristik tetap, diagnosis/);
  assert.match(report.observasiSOAP, /O — OBJEKTIF/);
});

test("client page has consent, one-question navigation, partial saves and automatic K2 psychoeducation", () => {
  const page = fs.readFileSync("hiv-assessment.html", "utf8");
  const client = fs.readFileSync("hiv-psychosocial-client.js", "utf8");
  assert.match(page, /id="consent-panel"/);
  assert.match(page, /id="quiz-panel"/);
  assert.match(page, /id="k2-psychoeducation"/);
  assert.match(page, /hiv-psychosocial-core\.js/);
  assert.match(client, /function renderCurrentQuestion\(\)/);
  assert.match(client, /async function saveDraft\(completed\)/);
  assert.match(client, /saveAndExit/);
  assert.match(client, /Pertanyaan yang dilewati akan tetap kosong/);
  assert.equal((client.match(/\$\("k2-psychoeducation"\)\.hidden=instrument!=="K2"/g) || []).length, 2);
});

test("new API routes are independent from retired questionnaire APIs and retain client data cleanup", () => {
  const worker = fs.readFileSync("worker.js", "utf8");
  const moduleSource = fs.readFileSync("hiv-psychosocial-worker.js", "utf8");
  const dashboard = fs.readFileSync("hiv-psychosocial-dashboard.js", "utf8");
  assert.match(worker, /createHivPsychosocialApi/);
  assert.match(worker, /"\/api\/hiv-psychosocial\/link"/);
  assert.match(worker, /"\/api\/hiv-psychosocial\/claim"/);
  assert.match(worker, /"\/api\/hiv-psychosocial\/results"/);
  assert.match(worker, /"\/api\/hiv-psychosocial\/review"/);
  assert.match(worker, /hivPsychosocialApi\.deleteClientRecords\(clientId,env\)/);
  assert.match(moduleSource, /callClientAccessLock/);
  assert.match(moduleSource, /accessTokenHash/);
  assert.match(moduleSource, /hiv-psychosocial-link:/);
  assert.match(moduleSource, /function recordKey\(inv\)/);
  assert.match(moduleSource, /record\.reportStatus==="final"/);
  assert.match(dashboard, /\/api\/hiv-psychosocial\/link/);
  assert.match(dashboard, /renderReportEditor/);
  assert.match(dashboard, /checkedSafetyIds/);
  assert.match(dashboard, /Cetak \/ Simpan PDF/);
  assert.match(dashboard, /Observasi Lanjutan sesuai SOAP/);
  assert.match(moduleSource, /observasiSOAP/);
  assert.match(moduleSource, /Struktur tujuh bagian laporan tidak valid/);
});

test("K2 community invitation displays a local QR bound to the selected client without auto-copying the URL", () => {
  const index = fs.readFileSync("index.html", "utf8");
  const dashboard = fs.readFileSync("hiv-psychosocial-dashboard.js", "utf8");
  const serviceWorker = fs.readFileSync("sw.js", "utf8");
  const qrSource = fs.readFileSync("qrcodejs.js", "utf8");
  const license = fs.readFileSync("qrcodejs-LICENSE.txt", "utf8");

  assert.ok(index.includes('qrcodejs.js?v=20261209-local-k2-qr-v1'));
  assert.ok(index.indexOf("qrcodejs.js") < index.indexOf("hiv-psychosocial-dashboard.js"));
  assert.doesNotMatch(index, /cdnjs\.cloudflare\.com\/ajax\/libs\/qrcodejs/);
  assert.match(dashboard, /cfg\.instrument==="K2"\?"Buat Tautan K2"/);
  assert.match(dashboard, /link\.searchParams\.set\("client",data\.clientId\)/);
  assert.match(dashboard, /link\.searchParams\.set\("instrument",data\.instrument\)/);
  assert.match(dashboard, /renderK2Qr\(qrUi,link\.toString\(\),clientId,data\.expiresAt\)/);
  assert.match(dashboard, /new window\.QRCode/);
  assert.match(dashboard, /if\(cfg\.instrument==="K2"\)input\.hidden=true/);
  assert.match(dashboard, /if\(cfg\.instrument==="K2"\)copy\.hidden=true/);
  const k2Flow = dashboard.split('if(cfg.instrument==="K2"){')[1].split('}else{')[0];
  assert.doesNotMatch(k2Flow, /navigator\.clipboard/);
  assert.match(serviceWorker, /"\/qrcodejs\.js"/);
  assert.match(qrSource, /Licensed under the MIT license/);
  assert.match(license, /The MIT License/);
});

test("main menu loads the new dashboard while the Jurnaling Klien workflow remains present", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const dashboardUi = fs.readFileSync("dashboard-ui.js", "utf8");
  const journal = fs.readFileSync("client-journaling.js", "utf8");
  const serviceWorker = fs.readFileSync("sw.js", "utf8");
  assert.match(html, /hiv-psychosocial-core\.js/);
  assert.match(html, /hiv-psychosocial-dashboard\.js/);
  assert.match(dashboardUi, /hiv-psychosocial-results/);
  assert.match(dashboardUi, /Hasil Asesmen Klinis &amp; Psikososial HIV/);
  assert.match(journal, /window\.ClientJournaling=/);
  assert.match(serviceWorker, /hiv-assessment\.html/);
});


test("K1 server endpoint refuses completion until all five grouped q19 answers exist", async () => {
  const codeK1="A".repeat(48), tokenK1="T".repeat(48), deviceId="c".repeat(64);
  const digestK1="a".repeat(64), deviceHash="c".repeat(64);
  const storage=new Map();
  storage.set("hiv-psychosocial-link:"+digestK1,JSON.stringify({
    clientId:"CLI-TEST-001",instrument:"K1",assessmentId:"ASSESS-K1-001",
    expiresAt:Date.now()+60000,accessTokenHash:digestK1
  }));
  const workerContext={};
  const workerSource=fs.readFileSync("hiv-psychosocial-worker.js","utf8").replace(/^export\s+/gm,"");
  vm.runInNewContext(workerSource+"\nglobalThis.createHivPsychosocialApi=createHivPsychosocialApi;",workerContext);
  const api=workerContext.createHivPsychosocialApi({
    jsonResponse:(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}}),
    readJson:async request=>({body:await request.json()}),
    validClientId:value=>/^CLI-[A-Za-z0-9-]+$/.test(value),
    sha256Hex:async value=>value===codeK1||value===tokenK1?digestK1:deviceHash,
    authenticateCounselor:async()=>null,
    clinicalAssessmentOpaqueToken:async()=>"opaque",
    callClientAccessLock:async()=>({ok:true}),
    appendClinicalAudit:async()=>true,
    defaultClientRecord:()=>({})
  });
  const env={ASESMEN_KV:{
    get:async key=>storage.get(key)||null,
    put:async(key,value)=>storage.set(key,value),
    delete:async key=>storage.delete(key),
    list:async()=>({keys:[],list_complete:true})
  }};
  const send=async(answers,completed,currentStep=0)=>{
    const request=new Request("https://example.test/api/hiv-psychosocial/submit",{
      method:"POST",
      headers:{"Content-Type":"application/json","X-HIV-Assessment-Token":tokenK1,"X-Client-Device-ID":deviceId},
      body:JSON.stringify({clientId:"CLI-TEST-001",code:codeK1,instrument:"K1",completed,
        consent:{accepted:true,version:"hiv-psychosocial-consent-2026-12-v1"},answers,currentStep})
    });
    return api.save(request,env);
  };

  const partial=completeK1({q19:{q19e:1}});
  const draftResponse=await send(partial,false,7);
  assert.equal(draftResponse.status,200);
  const draftBody=await draftResponse.json();
  assert.equal(draftBody.status,"draft");
  assert.equal(draftBody.answeredCount,20);
  assert.equal(draftBody.safetyPriority,true);
  const key="hiv-psychosocial:CLI-TEST-001:K1:ASSESS-K1-001";
  const draftRecord=JSON.parse(storage.get(key));
  assert.equal(draftRecord.currentStep,7);
  assert.equal(draftRecord.scoringResult.complete,false);
  assert.equal(draftRecord.scoringResult.dimensions[3].score,null);

  const resumeRequest=new Request("https://example.test/api/hiv-psychosocial?clientId=CLI-TEST-001&instrument=K1&code="+codeK1,{headers:{"X-HIV-Assessment-Token":tokenK1,"X-Client-Device-ID":deviceId}});
  const resumed=await api.get(resumeRequest,new URL(resumeRequest.url),env);
  const resumedBody=await resumed.json();
  assert.equal(resumedBody.draft.currentStep,7);
  assert.deepEqual(resumedBody.draft.answers.q19,{q19e:1});
  const invalidStep=await send(partial,false,21);
  assert.equal(invalidStep.status,400);
  assert.equal((await invalidStep.json()).code,"QUESTIONNAIRE_STEP_INVALID");
  const blocked=await send(partial,true);
  assert.equal(blocked.status,422);
  assert.equal((await blocked.json()).code,"ASSESSMENT_INCOMPLETE");
  assert.equal(JSON.parse(storage.get(key)).status,"draft");

  const complete=await send(completeK1(),true);
  assert.equal(complete.status,200);
  assert.equal((await complete.json()).status,"completed");
  assert.equal(JSON.parse(storage.get(key)).scoringResult.complete,true);
});

test("K2 server endpoint refuses a partial set of answers marked as completed", async () => {
  const code="B".repeat(48), token="U".repeat(48), deviceId="d".repeat(64);
  const digest="b".repeat(64), deviceHash="d".repeat(64);
  const storage=new Map();
  storage.set("hiv-psychosocial-link:"+digest,JSON.stringify({
    clientId:"CLI-TEST-002",instrument:"K2",assessmentId:"ASSESS-K2-001",
    expiresAt:Date.now()+60000,accessTokenHash:digest
  }));
  const workerContext={};
  const workerSource=fs.readFileSync("hiv-psychosocial-worker.js","utf8").replace(/^export\s+/gm,"");
  vm.runInNewContext(workerSource+"\nglobalThis.createHivPsychosocialApi=createHivPsychosocialApi;",workerContext);
  const api=workerContext.createHivPsychosocialApi({
    jsonResponse:(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}}),
    readJson:async request=>({body:await request.json()}),
    validClientId:value=>/^CLI-[A-Za-z0-9-]+$/.test(value),
    sha256Hex:async value=>value===code||value===token?digest:deviceHash,
    authenticateCounselor:async()=>null,
    clinicalAssessmentOpaqueToken:async()=>"opaque",
    callClientAccessLock:async()=>({ok:true}),
    appendClinicalAudit:async()=>true,
    defaultClientRecord:()=>({})
  });
  const env={ASESMEN_KV:{
    get:async key=>storage.get(key)||null,
    put:async(key,value)=>storage.set(key,value),
    delete:async key=>storage.delete(key),
    list:async()=>({keys:[],list_complete:true})
  }};
  const request=new Request("https://example.test/api/hiv-psychosocial/submit",{
    method:"POST",
    headers:{"Content-Type":"application/json","X-HIV-Assessment-Token":token,"X-Client-Device-ID":deviceId},
    body:JSON.stringify({clientId:"CLI-TEST-002",code,instrument:"K2",completed:true,
      consent:{accepted:true,version:"hiv-psychosocial-consent-2026-12-v1"},
      answers:{k2_01:1,k2_02:4}})
  });
  const response=await api.save(request,env);
  assert.equal(response.status,422);
  assert.equal((await response.json()).code,"ASSESSMENT_INCOMPLETE");
  assert.equal(storage.has("hiv-psychosocial:CLI-TEST-002:K2:ASSESS-K2-001"),false);
});
