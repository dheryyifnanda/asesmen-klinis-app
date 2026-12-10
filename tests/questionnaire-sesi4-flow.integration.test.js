"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const { TextEncoder, TextDecoder } = require("node:util");

const worker = fs.readFileSync("worker.js", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const appRelease = fs.readFileSync("app-v20261210.js", "utf8");
const recordsUi = fs.readFileSync("client-records.js", "utf8");
const workflowUi = fs.readFileSync("psych-tools-workflow.js", "utf8");

function extract(startMarker, endMarker) {
  const start = worker.indexOf(startMarker);
  assert.notEqual(start, -1, "missing worker declaration: " + startMarker);
  const end = worker.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, "missing end marker after: " + startMarker);
  return worker.slice(start, end);
}

function buildWorkerHarness() {
  const declarations = [
    extract("function securityHeaders()", "\nfunction jsonResponse"),
    extract("function jsonResponse(", "\nasync function readJson"),
    extract("async function readJson(", "\nasync function sha256Hex"),
    extract("async function sha256Hex(", "\nfunction safeEqual"),
    extract("async function handleCreateQuestionnaireLink(", "\nasync function handleResolveQuestionnaireLink"),
    extract("async function handleResolveQuestionnaireLink(", "\nasync function handleAllowSession"),
    extract("async function handleSaveClientProgress(", "\nconst CLINICAL_DOCUMENTATION_FIELDS"),
    extract("async function handleGetClientSession(", "\nfunction validateSessionSubmission"),
    extract("function validateSessionSubmission(", "\nfunction schemaHasDual"),
    extract("function schemaHasDual(", "\nasync function readClientGeminiConsent"),
    extract("async function handleClinicalClientDetail(", "\nasync function handleClinicalClientPhoto")
  ].join("\n\n");

  const setup = [
    'const GEMINI_CLIENT_AI_CONSENT_VERSION = "gemini-client-ai-consent-2026-12-v1";',
    "const auditEvents = [];",
    "async function authenticateCounselor(request) {",
    '  return request.headers.get("Authorization") === "Bearer test-counselor-token" ? { user: "synthetic-counselor" } : null;',
    "}",
    "async function authorizeClientRequest(request, clientId) {",
    '  return request.headers.get("X-Client-Share-Token") === "test-share-token" && request.headers.get("X-Client-Device-ID") === "test-device-token" ? "client" : null;',
    "}",
    'function validClientId(value) { return typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value); }',
    "function defaultClientRecord(clientId) {",
    '  return { clientId, clientName: "", lockedByName: false, submissions: {}, completedSessions: [], allowedSession: "none", allowedQuestionnaires: { lgbtqHivAwareness: false, hivResearch: false } };',
    "}",
    "async function appendClinicalAudit(env, clientId, actor, action, fields) { auditEvents.push({ clientId, action, fields }); }",
    "async function registerClientIdentity(env, clientId, clientName, source) {}",
    "async function verifyClinicalUnlock(request, env) {",
    "  const counselor = await authenticateCounselor(request, env);",
    '  return counselor ? { ok: true, counselor } : { ok: false, status: 401, message: "Autentikasi konselor diperlukan." };',
    "}"
  ].join("\n");
  const apiExport = [
    "globalThis.api = {",
    "  handleCreateQuestionnaireLink,",
    "  handleResolveQuestionnaireLink,",
    "  handleSaveClientProgress,",
    "  handleGetClientSession,",
    "  handleClinicalClientDetail,",
    "  validateSessionSubmission",
    "};"
  ].join("\n");

  const sandbox = {
    crypto: webcrypto,
    TextEncoder,
    TextDecoder,
    Request,
    Response,
    Headers,
    URL,
    URLSearchParams,
    btoa: value => Buffer.from(value, "binary").toString("base64"),
    console
  };
  vm.runInNewContext(setup + "\n" + declarations + "\n" + apiExport, sandbox);
  return sandbox.api;
}

function makeKv() {
  const store = new Map();
  return {
    store,
    namespace: {
      async get(key) { return store.has(key) ? store.get(key) : null; },
      async put(key, value) { store.set(key, String(value)); },
      async delete(key) { store.delete(key); },
      async list() { return { keys: [], list_complete: true }; }
    }
  };
}

function jsonRequest(url, method, body, headers) {
  return new Request(url, {
    method,
    headers: Object.assign({ "Content-Type": "application/json" }, headers || {}),
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

test("real Worker handlers complete the Sesi 4 link, save, privacy, and reviewer-result path", async () => {
  const api = buildWorkerHarness();
  const kv = makeKv();
  const env = { ASESMEN_KV: kv.namespace };
  const clientId = "CLIENT-E2E-001";

  const unauthorizedIssue = await api.handleCreateQuestionnaireLink(
    jsonRequest("https://app.test/api/questionnaire-link", "POST", { clientId, type: "sesi4" }),
    env
  );
  assert.equal(unauthorizedIssue.status, 401);

  const blockedSessionIssue = await api.handleCreateQuestionnaireLink(
    jsonRequest("https://app.test/api/questionnaire-link", "POST", { clientId, type: "sesi1" }, {
      Authorization: "Bearer test-counselor-token"
    }),
    env
  );
  assert.equal(blockedSessionIssue.status, 403);

  const issueResponse = await api.handleCreateQuestionnaireLink(
    jsonRequest("https://app.test/api/questionnaire-link", "POST", { clientId, type: "sesi4" }, {
      Authorization: "Bearer test-counselor-token"
    }),
    env
  );
  assert.equal(issueResponse.status, 200);
  const issued = await issueResponse.json();
  assert.equal(issued.ok, true);
  assert.equal(issued.sessionKey, "sesi4");
  assert.equal(issued.code.length, 43);
  assert.ok(Date.parse(issued.expiresAt) > Date.now());

  const resolvedResponse = await api.handleResolveQuestionnaireLink(
    new URL("https://app.test/api/questionnaire-link?code=" + encodeURIComponent(issued.code)),
    env
  );
  assert.equal(resolvedResponse.status, 200);
  const resolved = await resolvedResponse.json();
  assert.equal(resolved.clientId, clientId);
  assert.equal(resolved.module, "session");
  assert.equal(resolved.sessionKey, "sesi4");

  const answers = { "KONDISI-TERKINI-25": Array(25).fill(2) };
  const submission = {
    meta: { clientName: "Klien Uji Integrasi", activeSessionKey: "sesi4" },
    answers
  };
  assert.equal(api.validateSessionSubmission("sesi4", submission, true).ok, true);
  assert.equal(api.validateSessionSubmission("sesi4", { meta: {}, answers: {
    "KONDISI-TERKINI-25": Array(24).fill(2)
  } }, true).ok, false);
  assert.equal(api.validateSessionSubmission("sesi4", { meta: {}, answers: {
    "KONDISI-TERKINI-25": [...Array(24).fill(2), 4]
  } }, true).ok, false);

  const baseHeaders = {
    "X-Client-Share-Token": "test-share-token",
    "X-Client-Device-ID": "test-device-token",
    "X-Questionnaire-Code": issued.code
  };
  const wrongCodeSave = await api.handleSaveClientProgress(
    jsonRequest("https://app.test/api/client-session", "POST", {
      clientId, clientName: "Klien Uji Integrasi", sessionKey: "sesi4",
      completed: true, submission
    }, Object.assign({}, baseHeaders, { "X-Questionnaire-Code": "A".repeat(43) })),
    env, null
  );
  assert.equal(wrongCodeSave.status, 403);

  const otherSessionSave = await api.handleSaveClientProgress(
    jsonRequest("https://app.test/api/client-session", "POST", {
      clientId, sessionKey: "sesi3", completed: false, submission: { meta: {}, answers: {} }
    }, baseHeaders),
    env, null
  );
  assert.equal(otherSessionSave.status, 403);

  const invalidAnswerSave = await api.handleSaveClientProgress(
    jsonRequest("https://app.test/api/client-session", "POST", {
      clientId, sessionKey: "sesi4", completed: true,
      submission: { meta: {}, answers: { "KONDISI-TERKINI-25": Array(25).fill(4) } }
    }, baseHeaders),
    env, null
  );
  assert.equal(invalidAnswerSave.status, 400);

  const saveResponse = await api.handleSaveClientProgress(
    jsonRequest("https://app.test/api/client-session", "POST", {
      clientId,
      clientName: "Klien Uji Integrasi",
      sessionKey: "sesi4",
      completed: true,
      submission,
      consentLog: {
        accepted: true,
        version: "consent-2026-12-05-v1",
        clientNameAtConsent: "Klien Uji Integrasi",
        signatureMethod: "touchscreen-or-pointer",
        signatureDataUrl: "data:image/png;base64,AAAA",
        aiProcessingConsent: false
      }
    }, baseHeaders),
    env, null
  );
  assert.equal(saveResponse.status, 200);
  const saved = await saveResponse.json();
  assert.equal(saved.ok, true);
  assert.equal(saved.record.submissions, undefined, "client response must not disclose the stored answer payload");

  const stored = JSON.parse(await kv.namespace.get("client:" + clientId));
  assert.deepEqual(Array.from(stored.completedSessions), ["sesi4"]);
  assert.equal(stored.submissions.sesi4.completed, true);
  assert.equal(stored.submissions.sesi4.answers["KONDISI-TERKINI-25"].length, 25);
  assert.equal(stored.consentLog.accepted, true);

  const duplicateSave = await api.handleSaveClientProgress(
    jsonRequest("https://app.test/api/client-session", "POST", {
      clientId, clientName: "Klien Uji Integrasi", sessionKey: "sesi4",
      completed: true, submission
    }, baseHeaders),
    env, null
  );
  assert.equal(duplicateSave.status, 409);

  const reissueAfterCompletion = await api.handleCreateQuestionnaireLink(
    jsonRequest("https://app.test/api/questionnaire-link", "POST", { clientId, type: "sesi4" }, {
      Authorization: "Bearer test-counselor-token"
    }),
    env
  );
  assert.equal(reissueAfterCompletion.status, 409);

  const clientRead = await api.handleGetClientSession(
    new Request("https://app.test/api/client-session?clientId=" + clientId, { headers: baseHeaders }),
    new URL("https://app.test/api/client-session?clientId=" + clientId),
    env
  );
  assert.equal(clientRead.status, 200);
  const clientSafeRecord = await clientRead.json();
  assert.equal(clientSafeRecord.record.submissions, undefined);
  assert.deepEqual(Array.from(clientSafeRecord.record.completedSessions), ["sesi4"]);

  const reviewerRead = await api.handleClinicalClientDetail(
    new Request("https://app.test/api/clients/" + clientId, {
      headers: { Authorization: "Bearer test-counselor-token" }
    }),
    env,
    clientId
  );
  assert.equal(reviewerRead.status, 200);
  const reviewerData = await reviewerRead.json();
  assert.equal(reviewerData.record.questionnaires.sesi4.completed, true);
  assert.deepEqual(Array.from(reviewerData.record.questionnaires.sesi4.answers["KONDISI-TERKINI-25"]), Array(25).fill(2));
});

test("Sesi 4 respondent UI opens the form, saves drafts, completes, and renders reviewer scores", () => {
  assert.match(app, /btn-begin-quiz[\s\S]*buildQuestionQueue\(\)[\s\S]*renderCurrentQuestion\(\)[\s\S]*showView\("quiz"\)/);
  assert.match(app, /btn-next-question[\s\S]*completeActiveSession\(\)/);
  assert.match(app, /function completeActiveSession\(\)[\s\S]*pushClientProgressToServer\([\s\S]*completed: true/);
  assert.match(app, /function isSessionAllowedForClient\(sessionKey\)[\s\S]*completed\.includes\(sessionKey\)/);
  assert.match(app, /state\.serverRecord\.completedSessions\.includes\("sesi4"\)[\s\S]*showView\("done"\)/);
  assert.match(workflowUi, /createAndCopyQuestionnaireLink\("sesi4", true\)/);
  assert.match(recordsUi, /Object\.entries\(r\.questionnaires\s*\|\|\s*\{\}\)/);
  assert.match(recordsUi, /inst\.score/);
  assert.equal(appRelease, app, "the deployed versioned app asset must match app.js exactly");
});

test("only Sesi 4 can be issued; locked catalogue sessions and K1/K2 stay on their separate routes", () => {
  assert.match(worker, /const sessionKeys = \["sesi4"\]/);
  assert.match(worker, /questionnaireLink\.sessionKey !== "sesi4"/);
  assert.match(worker, /url\.pathname === "\/api\/hiv-psychosocial\/link"/);
  assert.match(workflowUi, /item\.key === "sesi4"/);
  assert.match(workflowUi, /12 sesi bernomor \(Sesi 1–12\) tercatat di katalog/);
  assert.match(workflowUi, /Sesi 13 belum memiliki spesifikasi/);
  assert.match(app, /available_exploratory/);
});
