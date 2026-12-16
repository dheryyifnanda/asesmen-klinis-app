import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../run-drawing-vision-validation.mjs", import.meta.url), "utf8");

test("drawing vision validation only requires the active Cloudflare and OpenAI providers", () => {
  assert.ok(source.includes('requiredSecrets = ["OPENAI_API_KEY", "CLOUDFLARE_API_TOKEN"]'));
  assert.ok(!source.includes("ANTHROPIC_API_KEY"));
  assert.ok(!source.includes("ANTHROPIC_MODEL"));
});

test("synthetic privacy marker is placed in client answers and checked before provider dispatch", () => {
  assert.ok(source.includes("story:"));
  assert.ok(source.includes("anythingElse:"));
  assert.ok(source.includes("bodyText.includes(marker)"));
  assert.ok(source.includes('input.prompt || "").includes(marker)'));
});

test("live synthetic test records both provider destinations and never authorizes activation", () => {
  assert.ok(source.includes('outbound.push({host:"api.cloudflare.com"'));
  assert.ok(source.includes("activationAllowed:false"));
  assert.ok(source.includes("qualityValidated:false"));
  assert.ok(source.includes("manualReviewRequired:true"));
});
