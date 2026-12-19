import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker=fs.readFileSync("worker.js","utf8");
const classStart=worker.indexOf("export class ClientAccessLock");
const releaseStart=worker.indexOf('if (body.type === "public_client_registration_release")',classStart);
const releaseEnd=worker.indexOf('if (body.type === "drawing_review_claim")',releaseStart);
const handlerStart=worker.indexOf("async function handleDeleteClient(");
const handlerEnd=worker.indexOf("\nasync function handleClientRetention(",handlerStart);
const handler=worker.slice(handlerStart,handlerEnd);
assert.ok(classStart>=0&&releaseStart>classStart&&releaseEnd>releaseStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart);
const operation=worker.slice(releaseStart,releaseEnd);

function harness(initial){
 const values=new Map(Object.entries(initial||{}));
 const storage={async transaction(fn){return fn({
  async get(key){return values.get(key);},
  async put(key,value){values.set(key,structuredClone(value));},
  async delete(key){values.delete(key);}
 });}};
 const sandbox={String,Number,Date,JSON,Boolean,Array,Object,structuredClone};
 vm.runInNewContext("async function dispatch(body){return await this.storage.transaction(async txn=>{"+operation+"return {ok:false,reason:'unhandled'};});}globalThis.dispatch=dispatch;",sandbox);
 return {async release(body){return sandbox.dispatch.call({storage},body);},read(){return values.get("public:registration");}};
}

test("phone registration release deletes only the matching per-phone claim",async()=>{
 const state={phoneHash:"a".repeat(64),nameHash:"b".repeat(64),clientId:"CLI-AAAAAAAAAAAAAAAAAAAAAAAA",completed:true};
 const h=harness({"public:registration":state});
 const result=await h.release({type:"public_client_registration_release",phoneHash:state.phoneHash,clientId:state.clientId});
 assert.equal(result.ok,true);
 assert.equal(result.alreadyReleased,false);
 assert.equal(h.read(),undefined);
});

test("phone registration release is idempotent after a partial deletion retry",async()=>{
 const h=harness();
 const result=await h.release({type:"public_client_registration_release",phoneHash:"a".repeat(64),clientId:"CLI-AAAAAAAAAAAAAAAAAAAAAAAA"});
 assert.equal(result.ok,true);
 assert.equal(result.alreadyReleased,true);
});

test("phone registration release refuses an incomplete claim",async()=>{
 const state={phoneHash:"a".repeat(64),nameHash:"b".repeat(64),clientId:"CLI-AAAAAAAAAAAAAAAAAAAAAAAA",completed:false};
 const h=harness({"public:registration":state});
 const result=await h.release({type:"public_client_registration_release",phoneHash:state.phoneHash,clientId:state.clientId});
 assert.equal(result.ok,false);
 assert.equal(result.reason,"registration_in_progress");
 assert.equal(h.read().clientId,state.clientId);
});

test("phone registration release rejects mismatched client or phone hash",async()=>{
 const state={phoneHash:"a".repeat(64),nameHash:"b".repeat(64),clientId:"CLI-AAAAAAAAAAAAAAAAAAAAAAAA",completed:true};
 const h=harness({"public:registration":state});
 const result=await h.release({type:"public_client_registration_release",phoneHash:"c".repeat(64),clientId:state.clientId});
 assert.equal(result.ok,false);
 assert.equal(result.reason,"registration_claim_mismatch");
 assert.equal(h.read().clientId,state.clientId);
});

test("client deletion removes only matching hashed phone indexes and releases claims before deleting registry",()=>{
 assert.match(handler,/indexedClientId!==clientId/);
 assert.match(handler,/client-phone:/);
 assert.match(handler,/public_client_registration_release/);
 assert.ok(handler.indexOf('public_client_registration_release')<handler.lastIndexOf('delete("client:" + clientId)'));
 assert.doesNotMatch(handler,/whatsappNumber/);
});
