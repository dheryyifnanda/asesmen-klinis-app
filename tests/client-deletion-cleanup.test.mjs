import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync("worker.js", "utf8");
const start = worker.indexOf("async function handleDeleteClient(");
const end = worker.indexOf("\nasync function handleClientRetention(", start);
assert.ok(start >= 0 && end > start, "client deletion handler must exist");
const handlerSource = worker.slice(start, end);

test("client deletion removes two-session assessment records, hashed invitations and session 25 archives", async () => {
  const clientId = "CLI-DELETE-TEST";
  const values = new Map([
    ["client:" + clientId, JSON.stringify({clientId, clientName:"Synthetic Client"})],
    ["clinical-assessment:" + clientId + ":assessment-001", JSON.stringify({clientId,status:"completed",answers:{Q1:1},consent:{signatureDataUrl:"data:image/png;base64,AA=="}})],
    ["clinical-assessment:" + clientId + ":assessment-002", JSON.stringify({clientId,status:"draft",answers:{Q1:0}})],
    ["clinical-assessment-link:hashed-invitation-001", JSON.stringify({clientId,assessmentId:"assessment-001"})],
    ["clinical-assessment-link:hashed-invitation-other", JSON.stringify({clientId:"CLI-OTHER",assessmentId:"assessment-003"})],
    ["session25-tat:" + clientId, JSON.stringify({clientId,slots:[]})],
    ["session25-ssct-review:" + clientId, JSON.stringify({clientId,review:"synthetic"})]
  ]);
  const deleted = [];
  const sandbox = {
    Date, JSON, String, Array, Object, URL,
    QUESTIONNAIRE_SESSION_KEYS:["sesi1","sesi2","sesi3"],
    authenticateCounselor:async()=>({user:"synthetic-reviewer",role:"counselor"}),
    validClientId:value=>typeof value==="string" && /^[A-Z0-9-]+$/.test(value),
    callClientAccessLock:async()=>({ok:true}),
    callReportEditLock:async()=>({ok:true,deleted:true}),
    hivPsychosocialApi:{deleteClientRecords:async()=>{}},
    jsonResponse:(body,status=200)=>({body,status}),
    console:{error:()=>{}}
  };
  vm.runInNewContext(handlerSource + "\nglobalThis.invoke = handleDeleteClient;", sandbox);
  const env = {ASESMEN_KV:{
    get:async key=>values.has(key)?values.get(key):null,
    put:async(key,value)=>{values.set(key,value);},
    delete:async key=>{deleted.push(key);values.delete(key);},
    list:async({prefix})=>({keys:[...values.keys()].filter(key=>key.startsWith(prefix)).map(name=>({name})),list_complete:true})
  }};
  const request = {};
  const url = new URL("https://internal.test/api/client?clientId="+encodeURIComponent(clientId));
  const result = await sandbox.invoke(request,url,env);
  assert.equal(result.status,200);
  assert.equal(result.body.deleted,true);
  for (const key of [
    "client:"+clientId,
    "clinical-assessment:"+clientId+":assessment-001",
    "clinical-assessment:"+clientId+":assessment-002",
    "clinical-assessment-link:hashed-invitation-001",
    "session25-tat:"+clientId,
    "session25-ssct-review:"+clientId
  ]) assert.equal(values.has(key),false,key+" should be deleted");
  assert.equal(values.has("clinical-assessment-link:hashed-invitation-other"),true,"another client's invitation must remain");
});

test("unreadable assessment invitation blocks deletion instead of reporting false success", async () => {
  const clientId = "CLI-DELETE-TEST";
  const values = new Map([
    ["client:"+clientId, JSON.stringify({clientId})],
    ["clinical-assessment-link:hashed-bad","{invalid-json"]
  ]);
  const sandbox = {
    Date, JSON, String, Array, Object, URL,
    QUESTIONNAIRE_SESSION_KEYS:["sesi1"],
    authenticateCounselor:async()=>({user:"synthetic-reviewer",role:"counselor"}),
    validClientId:value=>value===clientId,
    callClientAccessLock:async()=>({ok:true}),
    callReportEditLock:async()=>({ok:true,deleted:true}),
    hivPsychosocialApi:{deleteClientRecords:async()=>{}},
    jsonResponse:(body,status=200)=>({body,status}),
    console:{error:()=>{}}
  };
  vm.runInNewContext(handlerSource + "\nglobalThis.invoke = handleDeleteClient;", sandbox);
  const env = {ASESMEN_KV:{
    get:async key=>values.has(key)?values.get(key):null,
    put:async(key,value)=>{values.set(key,value);},
    delete:async key=>{values.delete(key);},
    list:async({prefix})=>({keys:[...values.keys()].filter(key=>key.startsWith(prefix)).map(name=>({name})),list_complete:true})
  }};
  const result = await sandbox.invoke({},new URL("https://internal.test/api/client?clientId="+clientId),env);
  assert.equal(result.status,503);
  assert.equal(values.has("client:"+clientId),true,"client registry must remain available for retry");
});
