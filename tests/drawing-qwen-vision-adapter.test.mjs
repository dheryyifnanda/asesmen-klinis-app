import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";
import { readFile } from "node:fs/promises";

function environment(aiRun){
 return {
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
}

function requestCtx(){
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

test("Gemini receives original HTP and PDI, Qwen is visual-only, Grok is text-only",async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,options)=>{
  const host=new URL(url).host,payload=JSON.parse(options.body);calls.push({host,payload});
  if(host==="generativelanguage.googleapis.com"){
   assert.ok(payload.contents[0].parts.some(part=>part.inlineData?.mimeType==="image/jpeg"));
   assert.match(payload.contents[0].parts.find(part=>part.text).text,/14 bagian/);
   assert.match(payload.contents[0].parts.find(part=>part.text).text,/jawaban tujuh pertanyaan PDI/i);
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Draf HTP Gemini 14 bagian."}]}}]}),{status:200});
  }
  assert.equal(host,"api.x.ai");
  assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
  assert.match(payload.input[1].content,/DRAF UTAMA GEMINI/);
  assert.equal(payload.store,false);return new Response(JSON.stringify({output:[{type:"message",content:[{type:"output_text",text:"Grok cross-check."}]}]}),{status:200});
 };
 try{
  const env=environment(async(model,input)=>{
   assert.equal(model,"@cf/qwen/qwen3.8-27b");
   assert.ok(input.messages[1].content.some(part=>part.type==="image_url"));
   assert.doesNotMatch(JSON.stringify(input),/client answer|Synthetic Client/);
   return {response:"Qwen visual observation: rumah, pohon, dan manusia terlihat."};
  });
  const result=await runDrawingAiParallel({env,requestCtx:requestCtx(),record:{clientName:"Synthetic Client",answers:{story:"client answer"},photos:{htp:"htp-composite"}}});
  assert.equal(result.status,"completed");
  assert.equal(result.primaryProvider,"gemini");
  assert.equal(result.reportSections,14);
  assert.equal(result.providers.gemini.status,"completed");
  assert.equal(result.providers.cloudflare.status,"completed");
  assert.equal(result.providers.grok.status,"completed");
  assert.deepEqual(calls.map(x=>x.host).sort(),["api.x.ai","generativelanguage.googleapis.com"]);
 }finally{globalThis.fetch=original;}
});

test("one HTP composite is loaded once and passed to both visual providers",async()=>{
 const original=globalThis.fetch;let geminiParts;
 globalThis.fetch=async(url,options)=>{
  if(String(url).includes("generativelanguage.googleapis.com")){
   geminiParts=JSON.parse(options.body).contents[0].parts;
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Gemini draft"}]}}]}),{status:200});
  }
  return new Response(JSON.stringify({output:[{type:"message",content:[{type:"output_text",text:"Grok cross-check"}]}]}),{status:200});
 };
 try{
  let getCount=0,qwenCount=0;
  const env=environment(async(_model,input)=>{qwenCount++;return {response:"Qwen observes one integrated HTP sheet"};});
  env.DRAWING_PHOTOS.get=async key=>{getCount++;assert.equal(key,"htp-composite");return {body:new Response(new Uint8Array([255,216,255,217])).body,httpMetadata:{contentType:"image/jpeg"}};};
  const result=await runDrawingAiParallel({env,requestCtx:requestCtx(),record:{answers:{story:"synthetic"},photos:{htp:"htp-composite"}}});
  assert.equal(result.status,"completed");assert.equal(getCount,1);assert.equal(qwenCount,1);
  assert.equal(geminiParts.filter(p=>p.inlineData).length,1);
 }finally{globalThis.fetch=original;}
});

test("Qwen license is approved only in production while DPA allowlist remains empty",async()=>{
 const wrangler=await readFile(new URL("../wrangler.toml",import.meta.url),"utf8");
 assert.equal((wrangler.match(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "true"/g)||[]).length,1);
 assert.equal((wrangler.match(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "false"/g)||[]).length,1);
 assert.equal((wrangler.match(/DPA_APPROVED_PROVIDERS = ""/g)||[]).length,2);
 assert.equal((wrangler.match(/CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS = ""/g)||[]).length,2);
 assert.equal((wrangler.match(/CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS = ""/g)||[]).length,2);
 assert.equal((wrangler.match(/CLINICAL_AI_ALLOW_SENSITIVE_MEDIA = "false"/g)||[]).length,2);
 assert.equal((wrangler.match(/AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED = "false"/g)||[]).length,2);
});

test("client consent accurately discloses Gemini, Qwen and Grok processing",async()=>{
 const client=await readFile(new URL("../sesi-menggambar.html",import.meta.url),"utf8");
 assert.match(client,/foto komposisi HTP dan tujuh jawaban PDI dikirim ke Gemini/i);
 assert.match(client,/Qwen menerima foto untuk deskripsi visual/i);
 assert.match(client,/xAI Grok menerima deskripsi visual Qwen dan jawaban PDI, tetapi tidak menerima foto/i);
 assert.doesNotMatch(client,/Gemini tidak menerima data sesi ini/);
});


test("counselor HTP review UI displays Gemini, Qwen and Grok results including fallback draft status",async()=>{
 const ui=await readFile(new URL("../psych-tools-workflow.js",import.meta.url),"utf8");
 assert.match(ui,/providerLabels=\{gemini:"Google Gemini",cloudflare:"Cloudflare Workers AI \/ Qwen",grok:"xAI Grok"\}/);
 assert.match(ui,/analysis\.draftProvider/);
 assert.match(ui,/analysis\.degraded===true/);
 assert.match(ui,/provider\.role==="fallback_draft"/);
 assert.match(ui,/provider\.result/);
 assert.match(ui,/element\("pre","ptw-muted",provider\.result\)/);
 assert.doesNotMatch(ui,/providerLabels=\{cloudflare:"Cloudflare Workers AI",openai:"OpenAI"\}/);
});
