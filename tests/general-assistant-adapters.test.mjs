import test from "node:test";
import assert from "node:assert/strict";
import {
  assistantProviderStatus,
  callGeneralAssistantProvider,
  getGeneralAssistantProviderOrder
} from "../assistant-provider-adapters.js";

const baseMessages = [{ role: "user", content: "Jelaskan fotosintesis secara singkat." }];
const response = body => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

test("all general assistant providers remain disabled unless explicitly enabled", () => {
  const status = assistantProviderStatus({
    OPENAI_API_KEY: "openai-test",
    ANTHROPIC_API_KEY: "anthropic-test",
    GEMINI_API_KEY: "gemini-test",
    AI: { run: async () => ({ response: "ok" }) }
  });
  assert.deepEqual(status.available, []);
  assert.deepEqual(getGeneralAssistantProviderOrder({}), []);
});

test("provider status requires both owner enable flag and provider credentials", () => {
  const status = assistantProviderStatus({
    AI_ASSISTANT_OPENAI_ENABLED: "true",
    OPENAI_API_KEY: "openai-test",
    AI_ASSISTANT_ANTHROPIC_ENABLED: "true",
    AI_ASSISTANT_GEMINI_ENABLED: "true",
    GEMINI_API_KEY: "gemini-test",
    AI_ASSISTANT_CLOUDFLARE_ENABLED: "true",
    AI: { run: async () => ({ response: "ok" }) },
    AI_ASSISTANT_CLOUDFLARE_MODEL: "@cf/test/model"
  });
  assert.equal(status.providers.openai.available, true);
  assert.equal(status.providers.anthropic.available, false);
  assert.equal(status.providers.anthropic.enabled, false);
  assert.equal(status.providers.gemini.available, true);
  assert.equal(status.providers.cloudflare.available, true);
});

test("disabled provider rejects before any outbound network call", async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("unexpected network"); };
  try {
    await assert.rejects(
      callGeneralAssistantProvider("openai", { OPENAI_API_KEY: "test" }, baseMessages),
      error => error.code === "ASSISTANT_PROVIDER_NOT_READY"
    );
    assert.equal(called, false);
  } finally { globalThis.fetch = originalFetch; }
});

test("OpenAI adapter sends only supplied chat messages and parses the response", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl = "";
  let requestBody;
  let requestHeaders;
  globalThis.fetch = async (url, init) => {
    requestUrl = String(url);
    requestHeaders = init.headers;
    requestBody = JSON.parse(init.body);
    return response({ choices: [{ message: { content: "Jawaban OpenAI" } }] });
  };
  try {
    const result = await callGeneralAssistantProvider("openai", {
      AI_ASSISTANT_OPENAI_ENABLED: "true",
      OPENAI_API_KEY: "test-key",
      AI_ASSISTANT_OPENAI_MODEL: "gpt-4.1-mini"
    }, baseMessages);
    assert.equal(requestUrl, "https://api.openai.com/v1/chat/completions");
    assert.equal(requestBody.messages[1].content, baseMessages[0].content);
    assert.equal(result.text, "Jawaban OpenAI");
  } finally { globalThis.fetch = originalFetch; }
});

test("Anthropic is hard-excluded even if an enable flag and API key are supplied", async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("Anthropic must not be called"); };
  try {
    await assert.rejects(
      callGeneralAssistantProvider("anthropic", {
        AI_ASSISTANT_ANTHROPIC_ENABLED: "true",
        ANTHROPIC_API_KEY: "test-key"
      }, baseMessages),
      error => error.code === "ASSISTANT_PROVIDER_NOT_READY"
    );
    assert.equal(called, false);
    assert.equal(getGeneralAssistantProviderOrder({
      AI_ASSISTANT_ANTHROPIC_ENABLED: "true",
      ANTHROPIC_API_KEY: "test-key"
    }).includes("anthropic"), false);
  } finally { globalThis.fetch = originalFetch; }
});

test("Gemini adapter maps assistant turns to model turns", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl = "";
  let requestBody;
  let requestHeaders;
  globalThis.fetch = async (url, init) => {
    requestUrl = String(url);
    requestHeaders = init.headers;
    requestBody = JSON.parse(init.body);
    return response({ candidates: [{ content: { parts: [{ text: "Jawaban Gemini" }] } }] });
  };
  try {
    const result = await callGeneralAssistantProvider("gemini", {
      AI_ASSISTANT_GEMINI_ENABLED: "true",
      GEMINI_API_KEY: "test-key"
    }, [{ role: "assistant", content: "Sebelumnya" }, { role: "user", content: "Pertanyaan" }]);
    assert.match(requestUrl, /generativelanguage\.googleapis\.com/);
    assert.equal(requestHeaders["x-goog-api-key"], "test-key");
    assert.equal(requestUrl.includes("test-key"), false);
    assert.equal(requestBody.contents[0].role, "model");
    assert.equal(result.text, "Jawaban Gemini");
  } finally { globalThis.fetch = originalFetch; }
});

test("Cloudflare Workers AI adapter uses the configured binding and model", async () => {
  let model = "";
  let request;
  const result = await callGeneralAssistantProvider("cloudflare", {
    AI_ASSISTANT_CLOUDFLARE_ENABLED: "true",
    AI_ASSISTANT_CLOUDFLARE_MODEL: "@cf/test/model",
    AI: { run: async (modelId, payload) => { model = modelId; request = payload; return { response: "Jawaban Cloudflare" }; } }
  }, baseMessages);
  assert.equal(model, "@cf/test/model");
  assert.equal(request.messages[1].content, baseMessages[0].content);
  assert.equal(result.text, "Jawaban Cloudflare");
});
