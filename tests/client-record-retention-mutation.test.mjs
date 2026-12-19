import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker=fs.readFileSync("worker.js","utf8");
const handlerStart=worker.indexOf("async function handleClientRetention(");
const handlerEnd=worker.indexOf("\nasync function ",handlerStart+30);
assert.ok(handlerStart>=0 && handlerEnd>handlerStart,"client retention handler must exist");
const handler=worker.slice(handlerStart,handlerEnd);
const doStart=worker.indexOf("export class ClientAccessLock");
const anonymizeStart=worker.indexOf('if (body.type === "client_record_anonymize")',doStart);
const shareStart=worker.indexOf('if (body.type === "client_record_share_update")',anonymizeStart);
const permissionStart=worker.indexOf('if (body.type === "client_record_permission_update")',shareStart);
const journalStart=worker.indexOf('if (body.type === "journal_entry_mutation")',permissionStart);
assert.ok(anonymizeStart>doStart && shareStart>anonymizeStart,"anonymization DO operation must exist");
assert.ok(permissionStart>shareStart && journalStart>permissionStart,"permission DO operation must exist");
const operations=worker.slice(anonymizeStart,shareStart)+worker.slice(permissionStart,journalStart);

function harness(initial) {
  const values=new Map([["client:CLI-SYNTHETIC",JSON.stringify(initial)]]);
  let queue=Promise.resolve();
  const kv={
    async get(key){return values.has(key)?values.get(key):null;},
    async put(key,value){values.set(key,value);}
  };
  const ctx={storage:{async get(){return undefined;}},blockConcurrencyWhile(fn){const next=queue.then(fn);queue=next.catch(()=>{});return next;}};
  const sandbox={Date,JSON,String,Array,Object,Number,Math,Response};
  vm.runInNewContext("async function dispatch(body) { "+operations+" return {ok:false,reason:'unhandled'}; } globalThis.dispatch=dispatch;",sandbox);
  const instance={ctx,env:{ASESMEN_KV:kv}};
  return {
    async run(body){const result=await sandbox.dispatch.call(instance,body);return result instanceof Response?await result.json():result;},
    read(){return JSON.parse(values.get("client:CLI-SYNTHETIC"));},
    values
  };
}

const initialRecord=()=>({
  clientId:"CLI-SYNTHETIC",
  clientName:"Synthetic Name",
  lockedByName:true,
  allowedQuestionnaires:{lgbtqHivAwareness:false,hivResearch:false},
  completedSessions:["sesi1"],
  consentLog:{clientNameAtConsent:"Synthetic Name",signedAt:"2026-12-01T00:00:00.000Z"},
  submissions:{
    sesi1:{completed:true,meta:{clientName:"Synthetic Name",identity:{fullName:"Synthetic Name",age:"30"}},answers:{Q1:1},savedAt:"2026-12-01T00:00:00.000Z"}
  },
  aiConsentsBySession:{sesi1:{clientNameAtConsent:"Synthetic Name",accepted:true}},
  lgbtqAffirmative:{clientConsent:{clientName:"Synthetic Name",accepted:true},notes:"Keep clinical notes unchanged"},
  otherConcurrentField:{revision:7}
});

test("retention handler delegates client aggregate writes and does not write stale snapshots",()=>{
  assert.match(handler,/type:"client_record_anonymize"/);
  assert.match(handler,/type:"client_record_share_update"/);
  assert.doesNotMatch(handler,/ASESMEN_KV\.put\(key,JSON\.stringify\(record\)\)/);
  assert.doesNotMatch(handler,/ASESMEN_KV\.put\(["']client:/);
});

test("anonymization serializes against concurrent permission changes and preserves unrelated client fields",async()=>{
  const h=harness(initialRecord());
  const [anonymized,permission]=await Promise.all([
    h.run({type:"client_record_anonymize",clientId:"CLI-SYNTHETIC",now:Date.parse("2026-12-19T12:00:00.000Z")}),
    h.run({type:"client_record_permission_update",clientId:"CLI-SYNTHETIC",permissionType:"questionnaire",questionnaireKey:"hivResearch",enabled:true,now:Date.parse("2026-12-19T12:00:01.000Z")})
  ]);
  assert.equal(anonymized.ok,true);
  assert.equal(permission.ok,true);
  const record=h.read();
  assert.equal(record.clientName,"Klien Anonim");
  assert.equal(record.consentLog.clientNameAtConsent,"Klien Anonim");
  assert.equal(record.submissions.sesi1.meta.clientName,"Klien Anonim");
  assert.equal(record.submissions.sesi1.meta.identity.fullName,"Klien Anonim");
  assert.equal(record.submissions.sesi1.meta.identity.age,"30");
  assert.equal(record.aiConsentsBySession.sesi1.clientNameAtConsent,"Klien Anonim");
  assert.equal(record.lgbtqAffirmative.clientConsent.clientName,"Klien Anonim");
  assert.equal(record.lgbtqAffirmative.notes,"Keep clinical notes unchanged");
  assert.equal(record.allowedQuestionnaires.hivResearch,true);
  assert.deepEqual(record.completedSessions,["sesi1"]);
  assert.deepEqual(record.otherConcurrentField,{revision:7});
  assert.equal(record.anonymizedAt,"2026-12-19T12:00:00.000Z");
});

test("anonymization fails closed on malformed aggregate data and missing clients",async()=>{
  const malformed=harness({...initialRecord(),submissions:[]});
  const rejected=await malformed.run({type:"client_record_anonymize",clientId:"CLI-SYNTHETIC",now:Date.now()});
  assert.equal(rejected.ok,false);
  assert.equal(rejected.reason,"invalid_client_record");
  assert.equal(malformed.read().clientName,"Synthetic Name");
  const missing=harness(initialRecord());
  const absent=await missing.run({type:"client_record_anonymize",clientId:"CLI-MISSING",now:Date.now()});
  assert.equal(absent.ok,false);
  assert.equal(absent.reason,"client_not_found");
});
