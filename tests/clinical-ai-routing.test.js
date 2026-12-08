const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const worker = fs.readFileSync("worker.js", "utf8");

test("every external clinical AI generation path consumes the server-side rate limit", () => {
  const calls = worker.match(/enforceAiGenerationRateLimit\(actor, env, clientId,/g) || [];
  assert.equal(calls.length, 4, "the rate-limit helper plus affirmative, session-record, and six-section generation call sites must be present");

  const affirmativeStart = worker.indexOf('if (requestedSessionKey === "affirmative" && body.action === "generate")');
  const sessionStart = worker.indexOf('if (body.action === "generate-session-record")');
  const mainStart = worker.indexOf("let structuredSections = null;");
  assert.ok(affirmativeStart >= 0 && sessionStart > affirmativeStart && mainStart > sessionStart);
  for (const [start, end] of [
    [affirmativeStart, sessionStart],
    [sessionStart, mainStart],
    [mainStart, worker.indexOf("if (!output.trim())", mainStart)]
  ]) {
    const segment = worker.slice(start, end);
    assert.ok(segment.includes("enforceAiGenerationRateLimit(actor, env, clientId,"), "AI generation path is missing its rate-limit gate");
    assert.ok(segment.includes("callClinicalAiModel("), "rate-limited path must contain its model invocation");
  }
});

test("rate limiting fails closed when Durable Object protection is unavailable", () => {
  const start = worker.indexOf("async function enforceAiGenerationRateLimit");
  const end = worker.indexOf("\n}\n", start) + 3;
  assert.ok(start >= 0 && end > start);
  const helper = worker.slice(start, end);
  assert.match(helper, /AI_RATE_LIMITED/);
  assert.match(helper, /AI_RATE_LIMIT_UNAVAILABLE/);
  assert.match(helper, /Batas AI tercapai/);
  assert.match(helper, /10 menit/);
  assert.match(helper, /return jsonResponse\([\s\S]*503\)/);
});

test("clinical AI routing never redirects an unapproved provider to Gemini", () => {
  const start = worker.indexOf("async function callClinicalAiModel");
  const end = worker.indexOf("\nasync function claimAiGenerationSlot", start);
  assert.ok(start >= 0 && end > start);
  const router = worker.slice(start, end);
  assert.match(router, /primary === "anthropic"/);
  assert.match(router, /CLINICAL_AI_PROVIDER_UNAVAILABLE/);
  assert.doesNotMatch(router, /callGeminiClinicalModel\(/);
});
