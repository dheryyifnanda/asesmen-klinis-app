import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";

test("Gemini and Grok use bounded 180-second deadlines; HTP prompt requires neutral handwriting description",()=>{
 const source=readFileSync(new URL("../drawing-ai-gemini.js",import.meta.url),"utf8");
 assert.equal((source.match(/timer=setTimeout\(\(\)=>controller\.abort\(\),180000\)/g)||[]).length,2);
 assert.match(source,/Deskripsikan tulisan tangan hanya secara netral/);
 assert.match(source,/Deskripsi grafonomis tulisan tangan tanpa grafologi kepribadian/);
 assert.match(source,/Jangan gunakan grafologi untuk menyimpulkan kepribadian/);
});

function readyEnv(aiRun) {
  const requests=[];
  const env={
    AI_ENABLED:"true",CLINICAL_GATE_ENABLED:"true",ACTIVE_AI_PROVIDERS:"gemini,grok,qwen,openrouter,xai",
    DPA_APPROVED_PROVIDERS:"gemini,qwen,grok",CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS:"gemini,qwen,grok",CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS:"gemini,qwen,grok",CLINICAL_AI_ALLOW_SENSITIVE_MEDIA:"true",
    CLINICAL_AUDIT_HMAC_KEY_V1:"synthetic-drawing-hmac-key-32-bytes-minimum",
    AI_CLINICAL_GEMINI_APPROVED:"true",AI_CLINICAL_GEMINI_MODEL_VALIDATED:"true",
    AI_CLINICAL_CLOUDFLARE_APPROVED:"true",AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED:"true",
    AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",AI_CLINICAL_QWEN_LICENSE_APPROVED:"true",
    AI_CLINICAL_GROK_APPROVED:"true",AI_CLINICAL_GROK_MODEL_VALIDATED:"true",
    GEMINI_API_KEY:"synthetic-gemini-key",XAI_API_KEY:"synthetic-xai-key",
    AI:{run:aiRun},
    DRAWING_PHOTOS:{get:async()=>({body:new Response(new Uint8Array([255,216,255,217])).body,httpMetadata:{contentType:"image/jpeg"}})}
  };
  return {env,requests};
}

function validRequestCtx() {
 return {
  clinicalRoleVerified:true,consentVerified:true,piiSanitizedBackend:true,hmacValid:true,checkpointValid:true,
  isClinicalData:true,containsSensitiveMedia:true,
  providerApprovalMap:{
   gemini:{dpaApproved:true,providerValidated:true,clinicalScopeAllowed:true,sensitiveMediaScopeAllowed:true},
   cloudflare:{dpaApproved:true,providerValidated:true,clinicalScopeAllowed:true,sensitiveMediaScopeAllowed:true},
   grok:{dpaApproved:true,providerValidated:true,clinicalScopeAllowed:true,sensitiveMediaScopeAllowed:true}
  }
 };
}

test("Gemini receives original HTP image and PDI; Qwen receives image only; Grok receives text only",async()=>{
 const original=globalThis.fetch, calls=[];
 globalThis.fetch=async(url,options)=>{
  const host=new URL(url).host,payload=JSON.parse(options.body);calls.push({host,payload});
  if(host==="generativelanguage.googleapis.com"){
   assert.equal(payload.contents[0].parts.some(p=>p.inlineData?.mimeType==="image/jpeg"),true);
   assert.match(payload.contents[0].parts.find(p=>p.text)?.text,/14 bagian/);
   assert.match(payload.contents[0].parts.find(p=>p.text)?.text,/jawaban/i);
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Draf HTP 14 bagian. Observasi dan hipotesis dipisahkan."}]}}]}),{status:200});
  }
  assert.equal(host,"api.x.ai");
  assert.equal(payload.store,false);
  assert.equal(payload.reasoning.effort,"low");
  assert.equal(payload.max_output_tokens,1200);
  assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
  assert.match(payload.input[1].content,/DRAF UTAMA GEMINI/);
  assert.match(payload.input[1].content,/DESKRIPSI VISUAL QWEN/);
  assert.match(payload.input[1].content,/JAWABAN PDI/);
  return new Response(JSON.stringify({output:[{type:"message",content:[{type:"output_text",text:"Pemeriksaan silang Grok selesai."}]}]}),{status:200});
 };
 try{
  const {env}=readyEnv(async(model,input)=>{
   assert.equal(model,"@cf/qwen/qwen3.8-27b");
   assert.equal(input.messages[1].content.some(p=>p.type==="image_url"),true);
   assert.equal(input.max_tokens,1800);
   assert.equal(input.max_completion_tokens,undefined);
   assert.doesNotMatch(JSON.stringify(input),/Jawaban PDI|saya merasa|Nama Klien/);
   return {response:"QWEN: rumah, pohon, figur manusia tampak dalam satu lembar."};
  });
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{clientName:"Nama Klien",answers:{story:"Saya merasa tenang."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"completed");
  assert.equal(result.primaryProvider,"gemini");
  assert.equal(result.reportSections,14);
  assert.equal(result.providers.gemini.status,"completed");
  assert.equal(result.providers.cloudflare.status,"completed");
  assert.equal(result.providers.grok.status,"completed");
  assert.deepEqual(calls.map(c=>c.host).sort(),["api.x.ai","generativelanguage.googleapis.com"]);
 }finally{globalThis.fetch=original;}
});

test("missing Gemini DPA blocks Gemini only; independently approved Qwen and Grok can produce a text-only fallback",async()=>{
 const original=globalThis.fetch;let geminiCalls=0,grokCalls=0,visionCalls=0;
 globalThis.fetch=async(url,options)=>{
  const host=new URL(String(url)).host;
  if(host==="generativelanguage.googleapis.com"){geminiCalls++;throw new Error("Gemini must not be called without its own DPA approval");}
  assert.equal(host,"api.x.ai");
  grokCalls++;
  const payload=JSON.parse(options.body);
  assert.equal(payload.store,false);
  assert.match(payload.input[1].content,/MODE CADANGAN/);
  assert.match(payload.input[1].content,/DESKRIPSI VISUAL QWEN/);
  assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
  return new Response(JSON.stringify({output:[{type:"message",content:[{type:"output_text",text:"Draf cadangan berbasis deskripsi visual Qwen dan PDI."}]}]}),{status:200});
 };
 try{
  const {env}=readyEnv(async()=>{visionCalls++;return {response:"Deskripsi visual HTP sintetis."};});
  env.DPA_APPROVED_PROVIDERS="qwen,grok";
  env.CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS="qwen,grok";
  env.CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS="qwen,grok";
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{answers:{story:"PDI sintetis."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"completed");
  assert.equal(result.draftProvider,"grok");
  assert.equal(result.providers.gemini.status,"blocked_setup");
  assert.equal(result.providers.cloudflare.status,"completed");
  assert.equal(result.providers.grok.status,"completed");
  assert.equal(geminiCalls,0,"unapproved Gemini must never be invoked");
  assert.equal(visionCalls,1,"approved Qwen may independently observe the synthetic image");
  assert.equal(grokCalls,1,"approved Grok may receive only Qwen text and PDI");
 }finally{globalThis.fetch=original;}
});

test("Gemini and Qwen can run when optional Grok is not approved or configured",async()=>{
 const original=globalThis.fetch;let geminiCalls=0,grokCalls=0,visionCalls=0;
 globalThis.fetch=async(url,options)=>{
  const host=new URL(String(url)).host;
  if(host==="generativelanguage.googleapis.com"){
   geminiCalls++;
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Draf utama Gemini sintetis."}]}}]}),{status:200});
  }
  if(host==="api.x.ai"){grokCalls++;throw new Error("Grok must not be called without approval");}
  throw new Error("Unexpected provider host "+host);
 };
 try{
  const {env}=readyEnv(async()=>{visionCalls++;return {response:"Deskripsi visual Qwen sintetis."};});
  env.ACTIVE_AI_PROVIDERS="gemini,qwen";
  env.DPA_APPROVED_PROVIDERS="gemini,qwen";
  env.CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS="gemini,qwen";
  env.CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS="gemini,qwen";
  env.XAI_API_KEY="";
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{answers:{story:"PDI sintetis."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"partial","Grok is optional; missing text cross-check must be disclosed as degraded");
  assert.equal(result.draftProvider,"gemini");
  assert.equal(result.providers.gemini.status,"completed");
  assert.equal(result.providers.cloudflare.status,"completed");
  assert.equal(result.providers.grok.status,"blocked_setup");
  assert.equal(geminiCalls,1);
  assert.equal(visionCalls,1);
  assert.equal(grokCalls,0,"unapproved/unconfigured Grok must never be invoked");
 }finally{globalThis.fetch=original;}
});

test("Gemini 503 falls back to a Grok text-only HTP draft using Qwen observations and PDI",async()=>{
 const original=globalThis.fetch;let grokCalls=0,geminiCalls=0;
 globalThis.fetch=async(url,options)=>{
  const host=String(url);
  if(host.includes("generativelanguage.googleapis.com")){geminiCalls++;return new Response(JSON.stringify({error:{status:"UNAVAILABLE",message:"Synthetic provider overload"}}),{status:503,headers:{"Content-Type":"application/json","Retry-After":"2"}});}
  if(host.includes("api.x.ai")){grokCalls++;const payload=JSON.parse(options.body);assert.equal(payload.store,false);assert.equal(payload.reasoning.effort,"low");assert.equal(payload.max_output_tokens,6000);assert.match(payload.input[1].content,/MODE CADANGAN/);assert.match(payload.input[1].content,/DESKRIPSI VISUAL QWEN/);assert.match(payload.input[1].content,/JAWABAN TUJUH PERTANYAAN PDI/);assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);return new Response(JSON.stringify({output:[{type:"message",content:[{type:"output_text",text:"Draf HTP cadangan lengkap 14 bagian berdasarkan deskripsi Qwen dan PDI."}]}]}),{status:200});}
  throw new Error("Unexpected provider host "+host);
 };
 try{
  const {env}=readyEnv(async()=>({response:"Qwen visual facts"}));
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{clientName:"Klien Sintetis",answers:{story:"Jawaban PDI sintetis."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"completed");
  assert.equal(result.degraded,true);
  assert.equal(result.draftProvider,"grok");
  assert.equal(result.providers.gemini.status,"failed");
  assert.equal(result.providers.cloudflare.status,"completed");
  assert.equal(result.providers.grok.status,"completed");
  assert.equal(result.providers.grok.role,"fallback_draft");
  assert.match(result.providers.gemini.error,/UNAVAILABLE/);
  assert.match(result.providers.gemini.error,/Synthetic provider overload/);
  assert.match(result.providers.gemini.error,/Retry-After 2s/);
  assert.equal(geminiCalls,4,"Gemini should use the bounded four-attempt retry policy for 503 responses");
  assert.equal(grokCalls,1,"Grok should generate the fallback draft without receiving the original image");
 }finally{globalThis.fetch=original;}
});


test("Qwen daily quota failure does not block Grok text-only cross-check of a successful Gemini draft",async()=>{
 const original=globalThis.fetch;let grokCalls=0,geminiCalls=0;
 globalThis.fetch=async(url,options)=>{
  const host=String(url);
  if(host.includes("generativelanguage.googleapis.com")){
   geminiCalls++;
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Draf HTP Gemini sintetis; observasi visual dari foto tersedia."}]}}]}),{status:200});
  }
  if(host.includes("api.x.ai")){
   grokCalls++;
   const payload=JSON.parse(options.body);
   assert.equal(payload.store,false);
   assert.match(payload.input[1].content,/DRAF UTAMA GEMINI/);
   assert.match(payload.input[1].content,/STATUS VISUAL QWEN: GAGAL\/TIDAK TERSEDIA/);
   assert.match(payload.input[1].content,/JAWABAN PDI/);
   assert.doesNotMatch(payload.input[1].content,/DESKRIPSI VISUAL QWEN \(hasil observasi visual independen\)/);
   assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
   return new Response(JSON.stringify({output:[{type:"message",content:[{type:"output_text",text:"Pemeriksaan silang teks Grok selesai; verifikasi visual independen Qwen tidak tersedia."}]}]}),{status:200});
  }
  throw new Error("Unexpected provider host "+host);
 };
 try{
  const {env}=readyEnv(async()=>{throw Object.assign(new Error("Qwen daily quota exhausted (3036)"),{code:3036});});
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{clientName:"Klien Sintetis",answers:{story:"Jawaban PDI sintetis."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"partial","missing Qwen visual support must be reported as partial, not complete");
  assert.equal(result.degraded,true);
  assert.equal(result.draftProvider,"gemini");
  assert.equal(result.providers.gemini.status,"completed");
  assert.equal(result.providers.cloudflare.status,"failed");
  assert.match(result.providers.cloudflare.error,/alokasi harian gratis habis/);
  assert.equal(result.providers.grok.status,"completed");
  assert.equal(result.providers.grok.role,"cross_check");
  assert.equal(geminiCalls,1);
  assert.equal(grokCalls,1,"Grok cross-check should run even when Qwen quota is exhausted");
 }finally{globalThis.fetch=original;}
});

test("Grok empty Responses output reports sanitized status and output type for diagnosis",async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async(url,options)=>{
  const host=String(url);
  if(host.includes("generativelanguage.googleapis.com"))return new Response(JSON.stringify({error:{status:"UNAVAILABLE",message:"Synthetic primary outage"}}),{status:503,headers:{"Content-Type":"application/json"}});
  if(host.includes("api.x.ai")){
   const payload=JSON.parse(options.body);
   assert.equal(payload.store,false);
   assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
   return new Response(JSON.stringify({status:"incomplete",incomplete_details:{reason:"max_output_tokens"},output:[{type:"reasoning"}]}),{status:200});
  }
  throw new Error("Unexpected provider host "+host);
 };
 try{
  const {env}=readyEnv(async()=>({response:"Qwen synthetic visual facts"}));
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{clientName:"Klien Sintetis",answers:{story:"PDI sintetis."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"partial");
  assert.equal(result.providers.grok.status,"failed");
  assert.match(result.providers.grok.error,/Grok empty output/);
  assert.match(result.providers.grok.error,/status incomplete/);
  assert.match(result.providers.grok.error,/output types reasoning/);
  assert.match(result.providers.grok.error,/max_output_tokens/);
 }finally{globalThis.fetch=original;}
});
