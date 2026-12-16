import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";

function imageObject() {
  const bytes = new Uint8Array([82,73,70,70,4,0,0,0,87,69,66,80]);
  return { body:new Response(bytes).body, httpMetadata:{contentType:"image/webp"} };
}

test("Cloudflare, Anthropic, and OpenAI run in parallel with separate non-diagnostic outputs",async()=>{
  const originalFetch=globalThis.fetch;
  const started=[];
  const requestBodies=[];
  let release;
  const allStarted=new Promise(resolve=>{release=resolve;});
  const waitForAll=async()=>{started.push("provider-call");if(started.length===5)release();await allStarted;};
  globalThis.fetch=async (url,options)=>{
    requestBodies.push(String(options?.body||""));
    await waitForAll();
    if(String(url).includes("api.anthropic.com")){
      const payload=JSON.parse(options.body);
      assert.equal(payload.model,"claude-haiku-5-5");
      assert.equal(payload.messages[0].content.filter(part=>part.type==="image").length,3);
      assert.equal(payload.messages[0].content[0].source.type,"base64");
      assert.doesNotMatch(JSON.stringify(payload),/Nama Rahasia/);
      return new Response(JSON.stringify({model:"claude-haiku-5-5",stop_reason:"end_turn",content:[{type:"text",text:"Anthropic: deskripsi visual tentatif."}]}),{status:200});
    }
    return new Response(JSON.stringify({choices:[{message:{content:"OpenAI: pengamatan visual tentatif."}}]}),{status:200});
  };
  try{
    const env={
      AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",
      AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",
      AI_CLINICAL_CLOUDFLARE_APPROVED:"true",
      AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED:"true",
      AI_ANTHROPIC_CLINICAL_APPROVED:"true",
      AI_ANTHROPIC_MODEL_VALIDATED:"true",
      AI_CLINICAL_OPENAI_APPROVED:"true",
      AI_CLINICAL_OPENAI_MODEL_VALIDATED:"true",
      ANTHROPIC_API_KEY:"test-anthropic-key",
      OPENAI_API_KEY:"test-openai-key",
      AI:{run:async(_model,input)=>{assert.equal(typeof input.image_b64,"string");assert.ok(input.image_b64.length>0);assert.equal(input.image,undefined);assert.doesNotMatch(input.prompt,/Nama Rahasia/);await waitForAll();return {response:"Cloudflare: deskripsi gambar."};}},
      DRAWING_PHOTOS:{get:async()=>imageObject()}
    };
    const result=await runDrawingAiParallel({env,record:{
      clientName:"Nama Rahasia",
      answers:{story:"Nama Rahasia tinggal di rumah."},
      photos:{house:"h",tree:"t",person:"p"}
    }});
    assert.equal(result.status,"completed");
    assert.equal(result.providers.cloudflare.status,"completed");
    assert.equal(result.providers.anthropic.status,"completed");
    assert.equal(result.providers.openai.status,"completed");
    assert.equal(started.length,5);
    assert.ok(requestBodies.every(body=>!body.includes("Nama Rahasia")));
    assert.match(result.providers.cloudflare.result,/Cloudflare/);
    assert.match(result.providers.anthropic.result,/Anthropic/);
    assert.match(result.providers.openai.result,/OpenAI/);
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
      AI_ANTHROPIC_CLINICAL_APPROVED:"true",AI_ANTHROPIC_MODEL_VALIDATED:"true",
      AI_CLINICAL_OPENAI_APPROVED:"true",AI_CLINICAL_OPENAI_MODEL_VALIDATED:"true",
      AI:{run:async()=>{aiCalls++;return {response:""};}},ANTHROPIC_API_KEY:"key",OPENAI_API_KEY:"key",
      DRAWING_PHOTOS:{get:async()=>imageObject()}
    },record:{answers:{},photos:{house:"h",tree:"t",person:"p"}}});
    assert.equal(result.status,"blocked_setup");
    assert.equal(aiCalls,0);
    assert.equal(fetchCalls,0);
  }finally{globalThis.fetch=originalFetch;}
});

test("provider calls remain blocked until all clinical approvals and model validations are true",async()=>{
  let aiCalls=0,fetchCalls=0;
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>{fetchCalls++;return new Response("{}",{status:200});};
  try{
    const result=await runDrawingAiParallel({env:{
      AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED:"true",
      AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",
      AI:{run:async()=>{aiCalls++;return {response:""};}},
      ANTHROPIC_API_KEY:"key",OPENAI_API_KEY:"key",
      DRAWING_PHOTOS:{get:async()=>imageObject()}
    },record:{answers:{},photos:{house:"h",tree:"t",person:"p"}}});
    assert.equal(result.status,"blocked_setup");
    assert.equal(aiCalls,0);
    assert.equal(fetchCalls,0);
  }finally{globalThis.fetch=originalFetch;}
});
