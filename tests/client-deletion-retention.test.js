const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const worker = fs.readFileSync("worker.js", "utf8");
const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");

function block(startMarker, endMarker) {
  const start = worker.indexOf(startMarker);
  const end = worker.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, "Missing source block: " + startMarker);
  return worker.slice(start, end);
}

test("deleted client notifications are not returned to the counselor dashboard", () => {
  const handler = block("async function handleGetNotifications", "\nasync function notifyCounselorOfCompletion");
  assert.match(handler, /validClientId\(String\(item\.clientId \|\| ""\)\)/);
  assert.match(handler, /ASESMEN_KV\.get\("client:" \+ item\.clientId\)/);
  assert.match(handler, /visibleNotifications\.push\(item\)/);
});

test("event notifications check client existence before and after the global history write", () => {
  const handler = block("async function notifyCounselorOfEvent", "\nasync function notifyCounselorOfCompletion");
  const beforeWrite = handler.indexOf('await env.ASESMEN_KV.get("client:" + details.clientId)');
  const historyWrite = handler.indexOf('await env.ASESMEN_KV.put("notifications:recent"');
  const afterWrite = handler.indexOf('if (!await env.ASESMEN_KV.get("client:" + details.clientId))');
  assert.ok(beforeWrite >= 0 && beforeWrite < historyWrite);
  assert.ok(afterWrite > historyWrite);
  assert.match(handler, /currentHistory\.filter\(item => !item \|\| item\.id !== id\)/);
});

test("client deletion clears report Durable Objects before clinical KV records and removes only that client's notifications", () => {
  const handler = block("async function handleDeleteClient", "\nasync function handleClientRetention");
  const reportLock = handler.indexOf('type: "report_edit_delete"');
  const firstClinicalKvDelete = handler.indexOf('for (const key of fixedKeys) await env.ASESMEN_KV.delete(key)');
  const notificationClear = handler.indexOf('item.clientId !== clientId');
  assert.ok(reportLock >= 0 && reportLock < firstClinicalKvDelete);
  assert.ok(notificationClear > firstClinicalKvDelete);
  assert.match(handler, /const revoked = await callClientAccessLock\(clientId, env, \{ type: "revoke" \}\)/);
  assert.match(handler, /if \(!revoked \|\| revoked\.ok !== true\)/);
  assert.match(handler, /otpRevoked\.ok !== true/);
  assert.match(handler, /notifications:recent/);
  assert.match(handler, /remaining\.slice\(0, 50\)/);
});

test("anonymization replaces names in structured consent, questionnaire, affirmative, profile, and notification metadata", () => {
  const handler = block('if (action==="anonymize") {', '} else if (action==="set_ttl")');
  for (const marker of [
    "record.consentLog.clientNameAtConsent=pseudonym",
    "submission.meta.clientName=pseudonym",
    "submission.meta.identity.fullName=pseudonym",
    "record.aiConsentsBySession",
    "consent.clientNameAtConsent=pseudonym",
    "record.lgbtqAffirmative.clientConsent.clientName=pseudonym",
    'profile.identity.fullName=pseudonym',
    'profile.identity.initials="KA"',
    "notifications:recent",
    "clientName:pseudonym",
    "body:pseudonym"
  ]) assert.ok(handler.includes(marker), "Missing structured anonymization field: " + marker);
  assert.match(handler, /const pseudonym="Klien Anonim"/);
});

test("anonymization continues to warn counselors that free-text notes require manual review", () => {
  assert.match(dashboard, /Teks bebas pada catatan tidak otomatis disamarkan/);
  assert.match(dashboard, /Periksa teks bebas\/dokumen terkait secara manual/);
});

test("clinical provider routing enforces the global external-provider kill switch before any provider adapter", async () => {
  const router = block("async function callClinicalAiModel", "\nasync function claimAiGenerationSlot");
  assert.match(router, /AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED/);
  assert.ok(router.indexOf("CLINICAL_AI_EXTERNAL_PROVIDERS_DISABLED") < router.indexOf('primary === "anthropic"'));

  const sandbox = {
    adapterCalled: false,
    callAnthropicClinicalModel: async () => {
      sandbox.adapterCalled = true;
      return { text: "must-not-run", model: "synthetic" };
    }
  };
  vm.runInNewContext(router + "\nglobalThis.invokeClinicalRouter = callClinicalAiModel;", sandbox);
  await assert.rejects(
    sandbox.invokeClinicalRouter(
      { AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED: "false", AI_CLINICAL_PRIMARY_PROVIDER: "anthropic" },
      "synthetic system prompt",
      "synthetic user content",
      { consentStatus: "setuju", aiAnthropicConsent: "setuju", aiAnthropicConsentNotes: "Synthetic explicit consent." },
      {}
    ),
    error => error.code === "CLINICAL_AI_EXTERNAL_PROVIDERS_DISABLED"
  );
  assert.equal(sandbox.adapterCalled, false);
});

test("Gemini clinical network implementation and obsolete model identifier are absent", () => {
  assert.doesNotMatch(worker, /GEMINI_CLINICAL_MODEL/);
  assert.doesNotMatch(worker, /gemini-3\.8-flash/);
  assert.doesNotMatch(worker, /generativelanguage\.googleapis\.com/);
  assert.match(worker, /GEMINI_CLINICAL_USE_RESTRICTED/);
});
