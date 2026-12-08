const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const worker = fs.readFileSync("worker.js", "utf8");

test("clinical AI routing never redirects an unapproved provider to Gemini", () => {
  const start = worker.indexOf("async function callClinicalAiModel");
  const end = worker.indexOf("\\nasync function claimAiGenerationSlot", start);
  assert.ok(start >= 0 && end > start);
  const router = worker.slice(start, end);
  assert.match(router, /primary === "anthropic"/);
  assert.match(router, /CLINICAL_AI_PROVIDER_UNAVAILABLE/);
  assert.doesNotMatch(router, /callGeminiClinicalModel\\(/);
});

test("Gemini remains explicitly blocked and external fallback remains disabled", () => {
  assert.match(worker, /GEMINI_CLINICAL_USE_RESTRICTED/);
  assert.match(worker, /externalFallbackEnabled: false/);
  assert.match(worker, /tidak ada fallback ke provider yang belum disetujui/);
});

test("AI generation quota remains disabled by application policy", () => {
  assert.doesNotMatch(worker, /Batas AI tercapai: maksimal 5 pembuatan draf/);
});
