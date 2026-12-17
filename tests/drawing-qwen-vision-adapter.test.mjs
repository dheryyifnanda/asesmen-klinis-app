import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";
import { readFile } from "node:fs/promises";

function environment(aiRun){
 return {
  AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",
  AI_CLINICAL_GEMINI_APPROVED:"true",AI_CLINICAL_GEMINI_MODEL_VALIDATED:"true",AI_CLINICAL_GEMINI_DPA_APPROVED:"true",
  AI_CLINICAL_CLOUDFLARE_APPROVED:"true",AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED:"true",
  AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",AI_CLINICAL_QWEN_LICENSE_APPROVED:"true",
  AI_CLINICAL_GROQ_APPROVED:"true",AI_CLINICAL_GROQ_MODEL_VALIDATED:"true",AI_CLINICAL_GROQ_DPA_APPROVED:"true",
  GEMINI_API_KEY:"synthetic-gemini-key",GROQ_API_KEY:"synthetic-groq-key",
  AI:{run:aiRun},
  DRAWING_PHOTOS:{get:async()=>({body:new Response(new Uint8Array([255,216,255,217])).body,httpMetadata:{contentType:"image/jpeg"}})}
 };
}

test("Gemini receives original HTP and PDI, Qwen is visual-only, Groq is text-only",async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,options)=>{
  const host=new URL(url).host,payload=JSON.parse(options.body);calls.push({host,payload});
  if(host==="generativelanguage.googleapis.com"){
   assert.ok(payload.contents[0].parts.some(part=>part.inlineData?.mimeType==="image/jpeg"));
   assert.match(payload.contents[0].parts.find(part=>part.text).text,/14 bagian/);
   assert.match(payload.contents[0].parts.find(part=>part.text).text,/jawaban tujuh pertanyaan PDI/i);
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Draf HTP Gemini 14 bagian."}]}}]}),{status:200});
  }
  assert.equal(host,"api.groq.com");
  assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
  assert.match(payload.messages[1].content,/DRAF UTAMA GEMINI/);
  return new Response(JSON.stringify({choices:[{message:{content:"Groq cross-check."}}]}),{status:200});
 };
 try{
  const env=environment(async(model,input)=>{
   assert.equal(model,"@cf/qwen/qwen3.8-27b");
   assert.ok(input.messages[1].content.some(part=>part.type==="image_url"));
   assert.doesNotMatch(JSON.stringify(input),/client answer|Synthetic Client/);
   return {response:"Qwen visual observation: rumah, pohon, dan manusia terlihat."};
  });
  const result=await runDrawingAiParallel({env,record:{clientName:"Synthetic Client",answers:{story:"client answer"},photos:{htp:"htp-composite"}}});
  assert.equal(result.status,"completed");
  assert.equal(result.primaryProvider,"gemini");
  assert.equal(result.reportSections,14);
  assert.equal(result.providers.gemini.status,"completed");
  assert.equal(result.providers.cloudflare.status,"completed");
  assert.equal(result.providers.groq.status,"completed");
  assert.deepEqual(calls.map(x=>x.host).sort(),["api.groq.com","generativelanguage.googleapis.com"]);
 }finally{globalThis.fetch=original;}
});

test("one HTP composite is loaded once and passed to both visual providers",async()=>{
 const original=globalThis.fetch;let geminiParts;
 globalThis.fetch=async(url,options)=>{
  if(String(url).includes("generativelanguage.googleapis.com")){
   geminiParts=JSON.parse(options.body).contents[0].parts;
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Gemini draft"}]}}]}),{status:200});
  }
  return new Response(JSON.stringify({choices:[{message:{content:"Groq cross-check"}}]}),{status:200});
 };
 try{
  let getCount=0,qwenCount=0;
  const env=environment(async(_model,input)=>{qwenCount++;return {response:"Qwen observes one integrated HTP sheet"};});
  env.DRAWING_PHOTOS.get=async key=>{getCount++;assert.equal(key,"htp-composite");return {body:new Response(new Uint8Array([255,216,255,217])).body,httpMetadata:{contentType:"image/jpeg"}};};
  const result=await runDrawingAiParallel({env,record:{answers:{story:"synthetic"},photos:{htp:"htp-composite"}}});
  assert.equal(result.status,"completed");assert.equal(getCount,1);assert.equal(qwenCount,1);
  assert.equal(geminiParts.filter(p=>p.inlineData).length,1);
 }finally{globalThis.fetch=original;}
});

test("Qwen license is approved only in production while external clinical processing stays disabled",async()=>{
 const wrangler=await readFile(new URL("../wrangler.toml",import.meta.url),"utf8");
 assert.equal((wrangler.match(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "true"/g)||[]).length,1);
 assert.equal((wrangler.match(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "false"/g)||[]).length,1);
 assert.equal((wrangler.match(/AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED = "false"/g)||[]).length,2);
 assert.equal((wrangler.match(/AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED = "false"/g)||[]).length,2);
});

test("client consent accurately discloses Gemini, Qwen and Groq processing",async()=>{
 const client=await readFile(new URL("../sesi-menggambar.html",import.meta.url),"utf8");
 assert.match(client,/foto komposisi HTP dan tujuh jawaban PDI dikirim ke Gemini/i);
 assert.match(client,/Qwen menerima foto untuk deskripsi visual/i);
 assert.match(client,/Groq menerima teks draf, deskripsi visual Qwen, dan jawaban PDI/i);
 assert.doesNotMatch(client,/Gemini tidak menerima data sesi ini/);
});
