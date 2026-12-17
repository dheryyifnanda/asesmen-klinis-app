import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";

function readyEnv(aiRun) {
  const requests=[];
  const env={
    AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",
    AI_CLINICAL_GEMINI_APPROVED:"true",AI_CLINICAL_GEMINI_MODEL_VALIDATED:"true",AI_CLINICAL_GEMINI_DPA_APPROVED:"true",
    AI_CLINICAL_CLOUDFLARE_APPROVED:"true",AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED:"true",
    AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",AI_CLINICAL_QWEN_LICENSE_APPROVED:"true",
    AI_CLINICAL_GROQ_APPROVED:"true",AI_CLINICAL_GROQ_MODEL_VALIDATED:"true",AI_CLINICAL_GROQ_DPA_APPROVED:"true",
    GEMINI_API_KEY:"synthetic-gemini-key",GROQ_API_KEY:"synthetic-groq-key",
    AI:{run:aiRun},
    DRAWING_PHOTOS:{get:async()=>({body:new Response(new Uint8Array([255,216,255,217])).body,httpMetadata:{contentType:"image/jpeg"}})}
  };
  return {env,requests};
}

test("Gemini receives original HTP image and PDI; Qwen receives image only; Groq receives text only",async()=>{
 const original=globalThis.fetch, calls=[];
 globalThis.fetch=async(url,options)=>{
  const host=new URL(url).host,payload=JSON.parse(options.body);calls.push({host,payload});
  if(host==="generativelanguage.googleapis.com"){
   assert.equal(payload.contents[0].parts.some(p=>p.inlineData?.mimeType==="image/jpeg"),true);
   assert.match(payload.contents[0].parts.find(p=>p.text)?.text,/14 bagian/);
   assert.match(payload.contents[0].parts.find(p=>p.text)?.text,/jawaban/i);
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Draf HTP 14 bagian. Observasi dan hipotesis dipisahkan."}]}}]}),{status:200});
  }
  assert.equal(host,"api.groq.com");
  assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
  assert.match(payload.messages[1].content,/DRAF UTAMA GEMINI/);
  return new Response(JSON.stringify({choices:[{message:{content:"Pemeriksaan silang Groq selesai."}}]}),{status:200});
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
  const result=await runDrawingAiParallel({env,record:{clientName:"Nama Klien",answers:{story:"Saya merasa tenang."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"completed");
  assert.equal(result.primaryProvider,"gemini");
  assert.equal(result.reportSections,14);
  assert.equal(result.providers.gemini.status,"completed");
  assert.equal(result.providers.cloudflare.status,"completed");
  assert.equal(result.providers.groq.status,"completed");
  assert.deepEqual(calls.map(c=>c.host).sort(),["api.groq.com","generativelanguage.googleapis.com"]);
 }finally{globalThis.fetch=original;}
});

test("provider governance gates block all external calls until every approval and DPA gate is true",async()=>{
 const original=globalThis.fetch;let fetchCalls=0,visionCalls=0;
 globalThis.fetch=async()=>{fetchCalls++;return new Response("{}",{status:200});};
 try{
  const {env}=readyEnv(async()=>{visionCalls++;return {response:"visual"};});
  env.AI_CLINICAL_GEMINI_DPA_APPROVED="false";
  const result=await runDrawingAiParallel({env,record:{answers:{},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"blocked_setup");
  assert.equal(fetchCalls,0);assert.equal(visionCalls,0);
 }finally{globalThis.fetch=original;}
});

test("Gemini failure blocks Groq dependent review while preserving independent Qwen result",async()=>{
 const original=globalThis.fetch;let groqCalls=0,geminiCalls=0;
 globalThis.fetch=async(url)=>{if(String(url).includes("groq.com"))groqCalls++;if(String(url).includes("generativelanguage.googleapis.com"))geminiCalls++;return new Response(JSON.stringify({error:{status:"UNAVAILABLE",message:"Synthetic provider overload"}}),{status:503,headers:{"Content-Type":"application/json","Retry-After":"2"}});};
 try{
  const {env}=readyEnv(async()=>({response:"Qwen visual facts"}));
  const result=await runDrawingAiParallel({env,record:{answers:{},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"partial");
  assert.equal(result.providers.gemini.status,"failed");
  assert.equal(result.providers.cloudflare.status,"completed");
  assert.equal(result.providers.groq.status,"blocked_dependency");
  assert.match(result.providers.gemini.error,/UNAVAILABLE/);
  assert.match(result.providers.gemini.error,/Synthetic provider overload/);
  assert.match(result.providers.gemini.error,/Retry-After 2s/);
  assert.equal(geminiCalls,4,"Gemini should use the bounded four-attempt retry policy for 503 responses");
  assert.equal(groqCalls,0);
 }finally{globalThis.fetch=original;}
});
