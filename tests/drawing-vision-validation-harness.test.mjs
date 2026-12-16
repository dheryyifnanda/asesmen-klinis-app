import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../run-drawing-vision-validation.mjs", import.meta.url), "utf8");

test("drawing vision validation only requires the active Cloudflare and OpenAI providers", () => {
  assert.match(source, /requiredSecrets = \\["OPENAI_API_KEY", "CLOUDFLARE_API_TOKEN"\\]/);
  assert.doesNotMatch(source, /ANTHROPIC_API_KEY|ANTHROPIC_MODEL/);
});

test("synthetic privacy marker is placed in client answers and checked before provider dispatch", () => {
  assert.match(source, /story:.*marker/);
  assert.match(source, /anythingElse:.*marker/);
  assert.match(source, /bodyText\\.includes\\(marker\\)/);
  assert.match(source, /input\\.prompt \\|\\| ""\\)\\.includes\\(marker\\)/);
});

test("live synthetic test records both provider destinations and never authorizes activation", () => {
  assert.match(source, /outbound\\.push\\(\\{host:"api\\.cloudflare\\.com"/);
  assert.match(source, /activationAllowed:false/);
  assert.match(source, /qualityValidated:false/);
  assert.match(source, /manualReviewRequired:true/);
});
