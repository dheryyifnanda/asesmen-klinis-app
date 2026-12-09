const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const readme = fs.readFileSync("README.md", "utf8");
const assistantDocs = fs.readFileSync("docs/GENERAL-AI-ASSISTANT.md", "utf8");
const teleDocs = fs.readFileSync("TELEKONSELING-IMPLEMENTASI.md", "utf8");
const providerValidationDocs = fs.readFileSync("docs/PROVIDER-SYNTHETIC-VALIDATION.md", "utf8");

test("README documents the complete current assessment sessions and guarded clinical AI state", () => {
  assert.match(readme, /WHODAS 2\.0/);
  assert.match(readme, /AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED=false/);
  assert.match(readme, /AI Assistant umum/);
  assert.match(readme, /Cari Web/);
  assert.doesNotMatch(readme, /gemini-3\.8-flash/);
  assert.doesNotMatch(readme, /Google Gemini API is the only generative AI provider for clinical workflows/);
});

test("general AI documentation matches production provider order and current models", () => {
  assert.match(assistantDocs, /gemini,openai,cloudflare/);
  assert.match(assistantDocs, /gpt-4\.1-mini/);
  assert.match(assistantDocs, /gemini-3\.5-flash-lite/);
  assert.match(assistantDocs, /gpt-6\.2-astra/);
  assert.match(assistantDocs, /AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED=false/);
  assert.match(assistantDocs, /browser memory only/i);
  assert.match(assistantDocs, /Cari Web|web search/i);
  assert.doesNotMatch(assistantDocs, /openai,anthropic,gemini,cloudflare/);
});

test("telecounseling docs describe Android WebView media permission boundaries and pending device tests", () => {
  assert.match(teleDocs, /onPermissionRequest/);
  assert.match(teleDocs, /RESOURCE_AUDIO_CAPTURE/);
  assert.match(teleDocs, /RESOURCE_VIDEO_CAPTURE/);
  assert.match(teleDocs, /Android fisik/);
  assert.match(teleDocs, /belum diverifikasi pada perangkat nyata/);
});

test("provider validation instructions separate offline synthetic checks from clinical approval", () => {
  assert.match(providerValidationDocs, /VALIDATION_DRY_RUN=1/);
  assert.match(providerValidationDocs, /VALIDATION_LIVE_SYNTHETIC=1/);
  assert.match(providerValidationDocs, /bukan uji klinis/i);
  assert.match(providerValidationDocs, /data klien nyata tidak digunakan/i);
  assert.match(providerValidationDocs, /AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED=false/);
});
