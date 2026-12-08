const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const worker = fs.readFileSync("worker.js", "utf8");
const ui = fs.readFileSync("assistant-floating.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const dashboardUi = fs.readFileSync("dashboard-ui.js", "utf8");
const adapter = fs.readFileSync("assistant-provider-adapters.js", "utf8");
const wrangler = fs.readFileSync("wrangler.toml", "utf8");

test("general assistant endpoints are separate from the clinical AI endpoint", () => {
  assert.match(worker, /\/api\/assistant\/status/);
  assert.match(worker, /\/api\/assistant\/chat/);
  assert.match(worker, /handleGeneralAssistantChat/);
  assert.match(worker, /handleAiClinicalAssistant/);
  assert.match(wrangler, /AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED = "false"/);
});

test("general assistant requires counselor authentication and explicit privacy acknowledgement", () => {
  const start = worker.indexOf("async function handleGeneralAssistantChat");
  const end = worker.indexOf("\nasync function handleAiClinicalAssistant", start);
  assert.ok(start >= 0 && end > start);
  const handler = worker.slice(start, end);
  assert.match(handler, /authenticateCounselor\(request, env\)/);
  assert.match(handler, /body\.privacyAcknowledged !== true/);
  assert.match(handler, /containsPotentialClientData\(messages\)/);
  assert.match(handler, /ASSISTANT_POTENTIAL_CLIENT_DATA/);
});

test("general assistant never loads client, assessment, or report records and does not persist chat", () => {
  const start = worker.indexOf("async function handleGeneralAssistantChat");
  const end = worker.indexOf("\nasync function handleAiClinicalAssistant", start);
  const handler = worker.slice(start, end);
  assert.doesNotMatch(handler, /ASESMEN_KV\.(get|put)/);
  assert.doesNotMatch(handler, /clientId|sessionKey|clinical-report/);
  assert.match(handler, /conversationStorage: "browser_memory_only"/);
});

test("automatic mode falls back only through owner-enabled configured providers", () => {
  assert.match(worker, /getGeneralAssistantProviderOrder\(env\)/);
  assert.match(worker, /for \(const provider of available\)/);
  assert.match(worker, /fallbackUsed: failures\.length > 0/);
  assert.match(adapter, /AI_ASSISTANT_OPENAI_ENABLED/);
  assert.match(adapter, /AI_ASSISTANT_GEMINI_ENABLED/);
  assert.match(adapter, /const PROVIDER_ORDER = \\["openai", "gemini", "cloudflare"\\]/);
  assert.match(adapter, /reason: "excluded_by_owner"/);
  assert.match(adapter, /if \(name === "anthropic"\) continue/);
  assert.match(adapter, /AI_ASSISTANT_CLOUDFLARE_ENABLED/);
});

test("comparison calls each enabled provider in parallel and returns partial failures", () => {
  assert.match(worker, /Promise\.all\(available\.map/);
  assert.match(worker, /successfulProviders/);
  assert.match(worker, /failedProviders/);
});

test("general assistant rate limit fails closed when Durable Objects are unavailable", () => {
  assert.match(worker, /general-assistant-rate-/);
  assert.match(worker, /ASSISTANT_RATE_LIMIT_UNAVAILABLE/);
  assert.match(worker, /maxAttempts: compareMode \? 3 : 15/);
});

test("only user-approved general assistant providers are enabled", () => {
  assert.match(wrangler, /AI_ASSISTANT_OPENAI_ENABLED = "true"/);
  assert.match(wrangler, /AI_ASSISTANT_GEMINI_ENABLED = "true"/);
  assert.match(wrangler, /AI_ASSISTANT_CLOUDFLARE_ENABLED = "true"/);
  assert.match(wrangler, /AI_ASSISTANT_ANTHROPIC_ENABLED = "false"/);
  assert.match(wrangler, /AI_ASSISTANT_AUTO_ORDER = "openai,gemini,cloudflare"/);
  assert.match(wrangler, /AI_ASSISTANT_CLOUDFLARE_MODEL = "@cf\/openai\/gpt-oss-20b"/);
  assert.match(wrangler, /AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED = "false"/);
});

test("floating assistant is only visible inside an authenticated counselor dashboard", () => {
  assert.match(ui, /asesmen_counselor_token/);
  assert.match(ui, /view-clinician/);
  assert.match(ui, /clinician-auth-box/);
  assert.match(ui, /clinician-report-panel/);
  assert.match(ui, /client-entry/);
  assert.match(ui, /client-questionnaire-protected/);
  assert.match(ui, /document.body.classList.contains\("client-questionnaire-protected"\)/);
  assert.match(ui, /view-quiz/);
  assert.match(ui, /view-portal/);
  assert.match(ui, /textContent = content/);
  assert.match(html, /assistant-floating\.js/);
  assert.match(html, /assistant-floating\.css/);
});

test("floating assistant tracks the rendered counselor navigation position", () => {
  const css = fs.readFileSync("assistant-floating.css", "utf8");
  assert.match(css, /z-index:2147483000!important/);
  assert.ok(dashboardUi.includes("#counselor-bottom-nav.dashboard-section-nav"));
  assert.match(dashboardUi, /z-index:9999 !important/);
  assert.match(ui, /getBoundingClientRect\(\)/);
  assert.match(ui, /viewportHeight - navRect\.top \+ 12/);
  assert.match(ui, /setProperty\("bottom", bottom \+ "px", "important"\)/);
  assert.match(ui, /setProperty\("z-index", "2147483000", "important"\)/);
  assert.match(ui, /addEventListener\("resize", syncFloatingPosition/);
  assert.match(ui, /childList: true, subtree: true/);
  assert.match(html, /assistant-floating\.css\?v=2/);
  assert.match(html, /assistant-floating\.js\?v=2/);
});

test("floating assistant never reads app state or includes client data in its API payload", () => {
  assert.doesNotMatch(ui, /state\.clientId|state\.serverRecord|client-session|clinical-report/);
  assert.match(ui, /privacyAcknowledged: true/);
  assert.match(ui, /messages: boundedHistory/);
  assert.match(ui, /historyLength > 15000/);
});

test("privacy filter rejects high-confidence client identifiers but permits general education", () => {
  const start = worker.indexOf("function containsPotentialClientData");
  const end = worker.indexOf("\n}", start) + 2;
  assert.ok(start >= 0 && end > start);
  const sandbox = {};
  vm.runInNewContext(worker.slice(start, end) + "\nglobalThis.containsPotentialClientData = containsPotentialClientData;", sandbox);
  assert.equal(sandbox.containsPotentialClientData([{ role: "user", content: "Jelaskan teori kognitif dalam psikologi." }]), false);
  assert.equal(sandbox.containsPotentialClientData([{ role: "user", content: "Kontak klien 081234567890" }]), true);
  assert.equal(sandbox.containsPotentialClientData([{ role: "user", content: "NIK 3201010101010001" }]), true);
  assert.equal(sandbox.containsPotentialClientData([{ role: "user", content: "Email klien: user@example.com" }]), true);
  assert.equal(sandbox.containsPotentialClientData([{ role: "user", content: "ID CLI-12345678" }]), true);
});

test("provider failures expose safe actionable diagnostics without logging prompts or secrets", () => {
  assert.match(adapter, /ASSISTANT_PROVIDER_AUTH_FAILED/);
  assert.match(adapter, /ASSISTANT_PROVIDER_MODEL_NOT_FOUND/);
  assert.match(adapter, /ASSISTANT_PROVIDER_RATE_LIMITED/);
  assert.match(adapter, /ASSISTANT_PROVIDER_TIMEOUT/);
  assert.match(worker, /assistant_provider_failed/);
  assert.match(worker, /providerErrorType/);
  const logStart = worker.indexOf('console.warn("assistant_provider_failed"');
  assert.ok(logStart >= 0);
  const logSnippet = worker.slice(logStart, logStart + 700);
  assert.doesNotMatch(logSnippet, /messages|content|prompt|API_KEY|Authorization/i);
  assert.match(ui, /Rincian:/);
  assert.match(ui, /item\.httpStatus/);
});
