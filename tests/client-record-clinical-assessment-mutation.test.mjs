import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker=fs.readFileSync("worker.js","utf8");
const handlerStart=worker.indexOf("async function handleSaveClinicalAssessment(");
const handlerEnd=worker.indexOf("\nasync function handleListClinicalAssessments(",handlerStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart,"clinical assessment save handler must exist");
const handler=worker.slice(handlerStart,handlerEnd);
const helperStart=worker.indexOf("async function persistClinicalAssessmentClientMetadata(");
const helperEnd=worker.indexOf("\nasync function handleSaveClinicalAssessment(",helperStart);
assert.ok(helperStart>=0&&helperEnd>helperStart,"client metadata persistence helper must exist");
const helper=worker.slice(helperStart,helperEnd);
const doStart=worker.indexOf("export class ClientAccessLock");
const operationStart=worker.indexOf('if (body.type === "client_record_clinical_assessment_update")',doStart);
const operationEnd=worker.indexOf('if (body.type === "client_record_session_progress_save")',operationStart);
const permissionStart=worker.indexOf('if (body.type === "client_record_permission_update")',operationEnd);
const permissionEnd=worker.indexOf('if (body.type === "journal_entry_mutation")',permissionStart);
assert.ok(operationStart>doStart&&operationEnd>operationStart,"serialized clinical assessment metadata operation must exist");
assert.ok(permissionStart>operationEnd&&permissionEnd>permissionStart,"serialized permission operation must exist");
const operation=worker.slice(operationStart,operationEnd)+worker.slice(permissionStart,permissionEnd);

function normalizeClientIdentityName(value){
 return String(value||"").normalize("NFKC").replace(/[\u200B-\u200D\u2060\uFEFF]/g,"").replace(/\p{Cf}/gu,"").trim().replace(/\s+/gu," ").toLocaleLowerCase("id-ID");
}
function harness(initial=null,failPut=false){
 const values=new Map();
 if(initial)values.set("client:CLI-SYNTHETIC",JSON.stringify(initial));
 let queue=Promise.resolve();
 const kv={
  async get(key){return values.has(key)?values.get(key):null;},
  async put(key,value){if(failPut)throw new Error("synthetic KV failure");values.set(key,value);}
 };
 const ctx={storage:{async get(){return undefined;}},blockConcurrencyWhile(fn){const next=queue.then(fn);queue=next.catch(()=>{});return next;}};
 const sandbox={Date,JSON,String,Array,Object,Number,Math,Response,normalizeClientIdentityName,
  QUESTIONNAIRE_SESSION_KEYS:["sesi1","sesi2","sesi3","sesi4"],
  defaultClientRecord:id=>({clientId:id,clientName:"",allowedSession:"sesi1",allowedQuestionnaires:{lgbtqHivAwareness:false,hivResearch:false},completedSessions:[],lockedByName:false,updatedAt:new Date().toISOString()})};
 vm.runInNewContext("async function dispatch(body) { "+operation+" return {ok:false,reason:'unhandled'}; } globalThis.dispatch=dispatch;",sandbox);
 const instance={ctx,env:{ASESMEN_KV:kv}};
 return {async run(body){const r=await sandbox.dispatch.call(instance,body);return r instanceof Response?await r.json():r;},
  read(){const raw=values.get("client:CLI-SYNTHETIC");return raw?JSON.parse(raw):null;}};
}
const args=(extra={})=>({type:"client_record_clinical_assessment_update",clientId:"CLI-SYNTHETIC",
 participantName:"Synthetic Client",clientAge:30,status:"completed",now:Date.parse("2026-12-19T12:00:00Z"),...extra});
const base=()=>({clientId:"CLI-SYNTHETIC",clientName:"Synthetic Client",lockedByName:true,
 allowedQuestionnaires:{lgbtqHivAwareness:false,hivResearch:false},completedSessions:["sesi1"],
 submissions:{sesi1:{answers:{Q1:1}}},updatedAt:"2026-12-01T00:00:00Z"});

test("clinical assessment handler delegates client aggregate mutation to Durable Object",()=>{
 assert.match(handler,/persistClinicalAssessmentClientMetadata\(env/);
 assert.match(handler,/completedReplay/);
 assert.match(handler,/sameCompletedPayload/);
 assert.doesNotMatch(handler,/ASESMEN_KV\.put\(clientKey/);
 assert.doesNotMatch(handler,/ASESMEN_KV\.put\(["']client:/);
 assert.match(helper,/type:"client_record_clinical_assessment_update"/);
});

test("metadata mutation serializes against concurrent permission and session updates",async()=>{
 const h=harness(base());
 const [assessment,permission]=await Promise.all([
  h.run(args()),
  h.run({type:"client_record_permission_update",clientId:"CLI-SYNTHETIC",permissionType:"questionnaire",questionnaireKey:"hivResearch",enabled:true,now:Date.now()})
 ]);
 assert.equal(assessment.ok,true,JSON.stringify(assessment));
 assert.equal(permission.ok,true,JSON.stringify(permission));
 const saved=h.read();
 assert.equal(saved.clinicalAssessmentStatus,"completed");
 assert.equal(saved.clinicalAssessmentAge,30);
 assert.equal(saved.allowedQuestionnaires.hivResearch,true);
 assert.deepEqual(saved.completedSessions,["sesi1"]);
 assert.deepEqual(saved.submissions.sesi1.answers,{Q1:1});
});

test("metadata update fills a missing identity and preserves independent fields",async()=>{
 const h=harness({...base(),clientName:"",lockedByName:false});
 const result=await h.run(args({status:"draft"}));
 assert.equal(result.ok,true);
 assert.equal(result.record.clientName,"Synthetic Client");
 assert.equal(result.record.lockedByName,true);
 assert.deepEqual(result.record.allowedQuestionnaires,base().allowedQuestionnaires);
});

test("identity reconciliation requires corroborated matching identity and does not overwrite a newer name",async()=>{
 const h=harness({...base(),clientName:"Previous Synthetic Identity"});
 const denied=await h.run(args());
 assert.equal(denied.ok,false);
 assert.equal(denied.reason,"identity_conflict");
 assert.equal(h.read().clientName,"Previous Synthetic Identity");
 const accepted=await h.run(args({corroboratedName:"Synthetic Client"}));
 assert.equal(accepted.ok,true);
 assert.equal(accepted.identityReconciled,true);
 assert.equal(h.read().clientName,"Synthetic Client");
 assert.equal(h.read().identitySource,"journal30_and_clinical_assessment_sesi1");
});

test("malformed payloads, malformed records, and KV failures fail closed",async()=>{
 const invalid=harness(base());
 assert.equal((await invalid.run(args({clientAge:12}))).reason,"invalid_payload");
 const malformed=harness([]);
 const bad=await malformed.run(args());
 assert.equal(bad.ok,false);
 assert.equal(bad.reason,"invalid_client_record");
 const failing=harness(base(),true);
 const failed=await failing.run(args());
 assert.equal(failed.ok,false);
 assert.equal(failed.reason,"storage_unavailable");
});
