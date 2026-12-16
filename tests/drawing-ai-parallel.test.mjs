import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";

function imageObject() {
  const bytes = new Uint8Array([82,73,70,70,4,0,0,0,87,69,66,80]);
  return { body:new Response(bytes).body, httpMetadata:{contentType:"image/webp"} };
}

test("Cloudflare Workers AI and OpenAI run in parallel with separate non-diagnostic outputs",async()=>{
  const originalFetch=globalThis.fetch;
  const started=[];
  let release;
  const allStarted=new Promise(resolve=>{release=resolve;});
  const waitForAll=async()=>{started.push("provider-call");if(started.length===4)release();await allStarted;};
  globalThis.fetch=async(url,options)=>{
    assert.match(String(url),/api\\.openai\\.com/);
    const payload=JSON.parse(options.body);
    assert.equal(payload.model,"gpt-4.1-mini");
    assert.equal(payload.messages[1].content.filter(part=>part.type==="image_url").length,3);
    assert.doesNotMatch(JSON.stringify(payload),/Nama Rahasia/);
    await waitForAll();
    return new Response(JSON.stringify({choices:[{message:{content:"OpenAI: pengamatan visual tentatif."}}]}),{status:200});
  };
  try{
    const env={
      AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",
      AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",
      AI_CLINICAL_CLOUDFLARE_APPROVED:"true",
      AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED:"true",
      AI_CLINICAL_OPENAI_APPROVED:"true",
      AI_CLINICAL_OPENAI_MODEL_VALIDATED:"true",
      OPENAI_API_KEY:"test-openai-key",
      AI:{run:async(_model,input)=>{
        assert.equal(typeof input.image_b64,"string");
        assert.ok(input.image_b64.length>0);
        assert.equal(input.image,undefined);
        assert.doesNotMatch(input.prompt,/Nama Rahasia/);
        await waitForAll();
        return {response:"Cloudflare: deskripsi gambar."};
      }},
      DRAWING_PHOTOS:{get:async()=>imageObject()}
    };
    const result=await runDrawingAiParallel({env,record:{
      clientName:"Nama Rahasia",answers:{story:"Nama Rahasia tinggal di rumah."},
      photos:{house:"h",tree:"t",person:"p"}
    }});
    assert.equal(result.status,"completed");
    assert.equal(result.providers.cloudflare.status,"completed");
    assert.equal(result.providers.openai.status,"completed");
    assert.equal(started.length,4);
    assert.match(result.providers.cloudflare.result,/Cloudflare/);
    assert.match(result.providers.openai.result,/OpenAI/);
    assert.equal("gemini" in result.providers,false);
    assert.equal("anthropic" in result.providers,false);
  }finally{globalThis.fetch=originalFetch;}
});

test("Cloudflare model license approval is required before any provider receives client data",async()=>{
  let aiCalls=0,fetchCalls=0;
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>{fetchCalls++;return new Response("{}",{status:200});};
  try{
    const result=await runDrawingAiParallel({env:{
      AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",
      AI_CLINICAL_CLOUDFLARE_APPROVED:"true",AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED:"true",
      AI_CLINICAL_OPENAI_APPROVED:"true",AI_CLINICAL_OPENAI_MODEL_VALIDATED:"true",
      AI:{run:async()=>{aiCalls++;return {response:""};}},OPENAI_API_KEY:"key",
      DRAWING_PHOTOS:{get:async()=>imageObject()}
    },record:{answers:{},photos:{house:"h",tree:"t",person:"p"}}});
    assert.equal(result.status,"blocked_setup");
    assert.equal(aiCalls,0);
    assert.equal(fetchCalls,0);
  }finally{globalThis.fetch=originalFetch;}
});

test("both clinical provider approvals and model validations are required before processing",async()=>{
  let aiCalls=0,fetchCalls=0;
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>{fetchCalls++;return new Response("{}",{status:200});};
  try{
    const result=await runDrawingAiParallel({env:{
      AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",
      AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",
      AI:{run:async()=>{aiCalls++;return {response:""};}},
      OPENAI_API_KEY:"key",
      DRAWING_PHOTOS:{get:async()=>imageObject()}
    },record:{answers:{},photos:{house:"h",tree:"t",person:"p"}}});
    assert.equal(result.status,"blocked_setup");
    assert.equal(aiCalls,0);
    assert.equal(fetchCalls,0);
  }finally{globalThis.fetch=originalFetch;}
});
