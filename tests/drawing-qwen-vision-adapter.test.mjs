import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";
import { readFile } from "node:fs/promises";

test("Qwen vision adapter sends multimodal image messages and extracts chat completion text", async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(String(url), "https://api.openai.com/v1/chat/completions");
    return new Response(JSON.stringify({ choices: [{ message: { content: "OpenAI synthetic observation." } }] }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const result = await runDrawingAiParallel({
      env: {
        AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED: "true",
        AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED: "true",
        AI_CLINICAL_QWEN_LICENSE_APPROVED: "true",
        AI_CLINICAL_CLOUDFLARE_APPROVED: "true",
        AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED: "true",
        AI_CLINICAL_OPENAI_APPROVED: "true",
        AI_CLINICAL_OPENAI_MODEL_VALIDATED: "true",
        AI_CLINICAL_CLOUDFLARE_MODEL: "@cf/qwen/qwen3.8-27b",
        AI_CLINICAL_OPENAI_MODEL: "gpt-4.1-mini",
        OPENAI_API_KEY: "synthetic-test-key",
        AI: { run: async (model, input) => { calls.push({ model, input }); return { choices: [{ message: { content: "Qwen synthetic visual observation." } }] }; } },
        DRAWING_PHOTOS: { get: async () => ({ body: new Response(new Uint8Array([1,2,3])).body, httpMetadata: { contentType: "image/jpeg" } }) }
      },
      record: { clientName: "Synthetic Client", answers: { story: "Synthetic test only." }, photos: { house: "h", tree: "t", person: "p" } }
    });
    assert.equal(result.status, "completed");
    assert.equal(calls.length, 3);
    assert.ok(calls.every(call => call.model === "@cf/qwen/qwen3.8-27b"));
    assert.ok(calls.every(call => Array.isArray(call.input.messages)));
    assert.ok(calls.every(call => call.input.max_completion_tokens === 1000));
    assert.ok(calls.every(call => call.input.messages[1].content.some(part => part.type === "image_url" && part.image_url.url.startsWith("data:image/jpeg;base64,"))));
    assert.match(result.providers.cloudflare.result, /Qwen synthetic visual observation/);
    assert.match(result.providers.cloudflare.result, /GAMBAR HOUSE/);
    assert.match(result.providers.openai.result, /OpenAI synthetic observation/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Qwen license and external clinical processing remain disabled in production configuration", async () => {
  const wrangler = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
  assert.equal((wrangler.match(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "false"/g) || []).length, 2);
  assert.equal((wrangler.match(/AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED = "false"/g) || []).length, 2);
  assert.equal((wrangler.match(/AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED = "false"/g) || []).length, 2);
});

test("client compresses drawing uploads to JPEG and loads the refreshed client bundle", async () => {
  const client = await readFile(new URL("../drawing-session-client.js", import.meta.url), "utf8");
  const page = await readFile(new URL("../sesi-menggambar.html", import.meta.url), "utf8");
  assert.ok(client.includes('canvas.toBlob(resolve,"image/jpeg",quality)'));
  assert.ok(client.includes('blob.type==="image/jpeg"'));
  assert.ok(page.includes("drawing-session-client.js?v=20261216-drawing-qwen-jpeg-v1"));
});
