import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";

function imageObject() {
  const bytes = new Uint8Array([82,73,70,70,4,0,0,0,87,69,66,80]);
  return { body:new Response(bytes).body, httpMetadata:{contentType:"image/webp"} };
}
function readyEnv(aiRun, fetchImpl) {
  return {
    AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",
    AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",
    AI_CLINICAL_QWEN_LICENSE_APPROVED:"true",
    AI_CLINICAL_CLOUDFLARE_APPROVED:"true",
    AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED:"true",
    AI_CLINICAL_OPENAI_APPROVED:"true",
    AI_CLINICAL_OPENAI_MODEL_VALIDATED:"true",
    OPENAI_API_KEY:"test-openai-key",
    AI:{run:aiRun},
    DRAWING_PHOTOS:{get:async()=>imageObject()}
  };
}

test("Qwen receives images only; OpenAI receives Qwen descriptions and client answers as text only",async()=>{
  const originalFetch=globalThis.fetch;
  const aiCalls=[];
  let openAiCalls=0;
  globalThis.fetch=async(url,options)=>{
    assert.match(String(url),/api\.openai\.com/);
    const payload=JSON.parse(options.body);
    assert.equal(payload.model,"gpt-4.1-mini");
    assert.equal(typeof payload.messages[1].content,"string");
    assert.doesNotMatch(JSON.stringify(payload),/image_url|data:image|Nama Rahasia|1234567890123456|081234567890|siti@example\.test|1994-02-03|Jl\. Melati/);
    assert.match(payload.messages[1].content,/NIK_DISAMARKAN|KONTAK_DISAMARKAN|EMAIL_DISAMARKAN|TANGGAL_LAHIR_DISAMARKAN|ALAMAT_DISAMARKAN/);
    assert.match(payload.messages[1].content,/QWEN-DESCRIPTION/);
    assert.match(payload.messages[1].content,/Saya merasa senang/);
    openAiCalls++;
    return new Response(JSON.stringify({choices:[{message:{content:"OpenAI: pertanyaan eksplorasi netral."}}]}),{status:200});
  };
  try{
    const env=readyEnv(async(model,input)=>{
      assert.equal(model,"@cf/qwen/qwen3.8-27b");
      assert.equal(input.messages[1].content.filter(part=>part.type==="image_url").length,1);
      assert.doesNotMatch(JSON.stringify(input),/Nama Rahasia|Saya merasa senang/);
      assert.match(input.messages[0].content,/HANYA mendeskripsikan/);
      aiCalls.push(model);
      return {response:"QWEN-DESCRIPTION: objek visual terlihat."};
    });
    const result=await runDrawingAiParallel({env,record:{
      clientName:"Nama Rahasia",answers:{story:"Nama Rahasia tinggal di rumah. NIK 1234567890123456, kontak 081234567890, email siti@example.test, lahir 1994-02-03, alamat Jl. Melati No. 2.",feeling:"Saya merasa senang"},
      photos:{house:"h",tree:"t",person:"p"}
    }});
    assert.equal(result.status,"completed");
    assert.equal(result.providers.cloudflare.status,"completed");
    assert.equal(result.providers.openai.status,"completed");
    assert.equal(aiCalls.length,3);
    assert.equal(openAiCalls,1);
    assert.match(result.providers.cloudflare.result,/GAMBAR HOUSE/);
    assert.match(result.providers.openai.result,/pertanyaan eksplorasi/);
  }finally{globalThis.fetch=originalFetch;}
});

test("OpenAI is not called when Qwen visual description fails",async()=>{
  const originalFetch=globalThis.fetch;
  let fetchCalls=0;
  globalThis.fetch=async()=>{fetchCalls++;return new Response("{}",{status:200});};
  try{
    const result=await runDrawingAiParallel({env:readyEnv(async()=>({response:""})),record:{
      answers:{story:"test"},photos:{house:"h",tree:"t",person:"p"}
    }});
    assert.equal(result.status,"failed");
    assert.equal(result.providers.cloudflare.status,"failed");
    assert.equal(result.providers.openai.status,"blocked_dependency");
    assert.equal(fetchCalls,0);
  }finally{globalThis.fetch=originalFetch;}
});

test("Qwen model license approval is required before any provider receives client data",async()=>{
  let aiCalls=0,fetchCalls=0;
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>{fetchCalls++;return new Response("{}",{status:200});};
  try{
    const env=readyEnv(async()=>{aiCalls++;return {response:""};});
    delete env.AI_CLINICAL_QWEN_LICENSE_APPROVED;
    const result=await runDrawingAiParallel({env,record:{answers:{},photos:{house:"h",tree:"t",person:"p"}}});
    assert.equal(result.status,"blocked_setup");
    assert.equal(aiCalls,0);
    assert.equal(fetchCalls,0);
  }finally{globalThis.fetch=originalFetch;}
});

test("both provider approvals and model validations are required before processing",async()=>{
  let aiCalls=0,fetchCalls=0;
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>{fetchCalls++;return new Response("{}",{status:200});};
  try{
    const env=readyEnv(async()=>{aiCalls++;return {response:""};});
    env.AI_CLINICAL_OPENAI_MODEL_VALIDATED="false";
    const result=await runDrawingAiParallel({env,record:{answers:{},photos:{house:"h",tree:"t",person:"p"}}});
    assert.equal(result.status,"blocked_setup");
    assert.equal(aiCalls,0);
    assert.equal(fetchCalls,0);
  }finally{globalThis.fetch=originalFetch;}
});
