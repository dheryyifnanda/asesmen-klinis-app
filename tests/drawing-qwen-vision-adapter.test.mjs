import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";
import { readFile } from "node:fs/promises";

test("Qwen vision adapter sends image-only prompts and OpenAI receives text-only context", async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    const payload=JSON.parse(options.body);
    assert.equal(typeof payload.messages[1].content,"string");
    assert.doesNotMatch(JSON.stringify(payload),/image_url|data:image/);
    assert.match(payload.messages[1].content,/Qwen visual observation/);
    return new Response(JSON.stringify({ choices: [{ message: { content: "OpenAI exploration text." } }] }), { status: 200, headers: { "Content-Type": "application/json" } });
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
        AI: { run: async (model, input) => {
          calls.push({ model, input });
          assert.doesNotMatch(JSON.stringify(input),/client answer|Synthetic Client/);
          return { choices: [{ message: { content: "Qwen visual observation: garis dan objek terlihat." } }] };
        } },
        DRAWING_PHOTOS: { get: async () => ({ body: new Response(new Uint8Array([1,2,3])).body, httpMetadata: { contentType: "image/jpeg" } }) }
      },
      record: { clientName: "Synthetic Client", answers: { story: "client answer" }, photos: { house: "h", tree: "t", person: "p" } }
    });
    assert.equal(result.status, "completed");
    assert.equal(calls.length, 3);
    assert.ok(calls.every(call => call.model === "@cf/qwen/qwen3.8-27b"));
    assert.ok(calls.every(call => call.input.messages[1].content.some(part => part.type === "image_url" && part.image_url.url.startsWith("data:image/jpeg;base64,"))));
    assert.match(result.providers.cloudflare.result, /Qwen visual observation/);
    assert.match(result.providers.openai.result, /OpenAI exploration text/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("one HTP composite is sent once and all three elements must be verified on the same sheet", async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.match(payload.messages[1].content,/Qwen visual observation/);
    return new Response(JSON.stringify({ choices: [{ message: { content: "OpenAI exploration text." } }] }), { status: 200, headers: { "Content-Type": "application/json" } });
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
        AI: { run: async (model, input) => {
          calls.push({ model, input });
          return { choices: [{ message: { content: "Qwen visual observation: rumah, pohon, dan orang terlihat pada satu lembar." } }] };
        } },
        DRAWING_PHOTOS: { get: async key => {
          assert.equal(key,"htp-composite");
          return { body: new Response(new Uint8Array([1,2,3])).body, httpMetadata: { contentType: "image/jpeg" } };
        } }
      },
      record: { clientName: "Synthetic Client", answers: { story: "synthetic answer" }, photos: { htp: "htp-composite" } }
    });
    assert.equal(result.status,"completed");
    assert.equal(calls.length,1);
    assert.equal(calls[0].model,"@cf/qwen/qwen3.8-27b");
    const prompt=calls[0].input.messages[1].content[0].text;
    assert.match(prompt,/satu komposisi HTP secara utuh/);
    assert.match(prompt,/rumah, pohon, dan orang masing-masing benar-benar terlihat pada lembar yang sama/);
    assert.match(prompt,/jangan menganggapnya ada atau mengarang detail/);
    assert.match(result.providers.cloudflare.result,/PAKET GAMBAR HTP/);
    assert.match(result.providers.openai.result,/OpenAI exploration text/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Qwen license is approved only for production while clinical processing remains disabled", async () => {
  const wrangler = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
  assert.equal((wrangler.match(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "true"/g) || []).length, 1);
  assert.equal((wrangler.match(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "false"/g) || []).length, 1);
  assert.equal((wrangler.match(/AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED = "false"/g) || []).length, 2);
  assert.equal((wrangler.match(/AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED = "false"/g) || []).length, 2);
});

test("client consent explains separated image and text processing without Gemini", async () => {
  const client = await readFile(new URL("../sesi-menggambar.html", import.meta.url), "utf8");
  assert.match(client,/Qwen hanya untuk deskripsi visual dan transkripsi tulisan/);
  assert.match(client,/OpenAI tidak menerima foto asli/);
  assert.match(client,/Gemini tidak menerima data sesi ini/);
});
