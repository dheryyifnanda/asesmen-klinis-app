const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("app.js", "utf8");
const bootstrap = fs.readFileSync("clinical-hub-bootstrap.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");

function between(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, "Missing start marker: " + startMarker);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, "Missing end marker: " + endMarker);
  return source.slice(start, end);
}

test("client session request context captures client, share, device, counselor and session identity", () => {
  const helperSource = between(app, "function captureClientSessionContext(overrides)", "window.addEventListener(\"clinical:client-draft-status\"");
  const sandbox = {
    state: {
      clientId: "CLI-A",
      clientShareToken: "share-A",
      clientDeviceId: "device-A",
      counselorToken: "counselor-A",
      meta: { activeSessionKey: "sesi2" }
    }
  };
  vm.runInNewContext(helperSource, sandbox);
  const context = sandbox.captureClientSessionContext();
  assert.equal(context.clientId, "CLI-A");
  assert.equal(context.shareToken, "share-A");
  assert.equal(context.deviceId, "device-A");
  assert.equal(context.counselorToken, "counselor-A");
  assert.equal(context.sessionKey, "sesi2");
  assert.equal(sandbox.isClientSessionContextCurrent(context), true);

  sandbox.state.clientId = "CLI-B";
  assert.equal(sandbox.isClientSessionContextCurrent(context), false);
  sandbox.state.clientId = "CLI-A";
  sandbox.state.clientShareToken = "share-B";
  assert.equal(sandbox.isClientSessionContextCurrent(context), false);
  sandbox.state.clientShareToken = "share-A";
  sandbox.state.meta.activeSessionKey = "sesi3";
  assert.equal(sandbox.isClientSessionContextCurrent(context), false);
});

test("session bootstrap rejects stale responses and mismatched server client IDs", () => {
  const sync = between(app, "async function syncClientSessionFromServer()", "async function pushClientProgressToServer(payload)");
  assert.match(sync, /var requestContext = captureClientSessionContext\(\)/);
  assert.match(sync, /encodeURIComponent\(requestContext\.clientId\)/);
  assert.match(sync, /requestContext\.shareToken/);
  assert.match(sync, /requestContext\.deviceId/);
  assert.match(sync, /requestContext\.counselorToken/);
  assert.match(sync, /if \(!isCurrent\(\)\) return;/);
  assert.match(sync, /data\.record\.clientId \|\| ""\) !== requestContext\.clientId/);
  assert.match(sync, /onRecover: function \(submission, timingByInstrument\)/);
  assert.match(sync, /if \(!isClientSessionContextCurrent\(recoveryContext\)\) return;/);
});

test("client progress save sends captured credentials and never applies a stale response", () => {
  const save = between(app, "async function pushClientProgressToServer(payload)", "async function ensureClientShareToken()");
  assert.match(save, /captureClientSessionContext\(\{/);
  assert.match(save, /clientId: requestContext\.clientId/);
  assert.match(save, /clientShareToken/);
  assert.match(save, /clientDeviceId/);
  assert.match(save, /questionnaireCode: payload\.questionnaireCode/);
  assert.match(save, /requestContext\.questionnaireCode \? \{ "X-Questionnaire-Code": requestContext\.questionnaireCode \}/);
  assert.match(save, /Authorization: "Bearer " \+ requestContext\.counselorToken/);
  assert.match(save, /body: JSON\.stringify\(requestBody\)/);
  assert.match(save, /if \(!isCurrent\(\)\) return null;/);
  assert.match(save, /data\.record\.clientId \|\| ""\) !== requestContext\.clientId/);
  assert.ok(save.indexOf("if (!isCurrent()) return null;") < save.indexOf("applyServerRecordToState(data.record)"));
  assert.ok(save.includes("if (isCurrent()) state.lastClientSaveError"));
});

test("debounced autosave snapshots identity, credentials, session, timing and related clinical fields before the timer runs", () => {
  const schedule = between(app, "function scheduleClientDraftSave()", "function buildQuestionQueue(sessionKey)");
  assert.match(schedule, /var requestContext = captureClientSessionContext\(\)/);
  assert.match(schedule, /var snapshot = JSON\.parse\(JSON\.stringify\(currentClientSubmission\(\)\)\)/);
  assert.match(schedule, /var timingSnapshot = JSON\.parse\(JSON\.stringify\(state\.timingByInstrument \|\| \{\}\)\)/);
  assert.match(schedule, /clientId: requestContext\.clientId/);
  assert.match(schedule, /shareToken: requestContext\.shareToken/);
  assert.match(schedule, /deviceId: requestContext\.deviceId/);
  assert.match(schedule, /questionnaireCode: requestContext\.questionnaireCode/);
  const bootstrapSync = between(bootstrap, "function syncClientSubmission(context)", "function flushClientQueue(context)");
  assert.match(bootstrapSync, /target\.questionnaireCode/);
  assert.match(bootstrapSync, /"X-Questionnaire-Code"/);
  assert.match(schedule, /sessionKey: requestContext\.sessionKey/);
  assert.match(schedule, /clinicalReview: reviewSnapshot/);
  assert.match(schedule, /consentLog: consentSnapshot/);
  assert.match(schedule, /soapNote: soapSnapshot/);
  assert.match(schedule, /clientShareToken: requestContext\.shareToken/);
  assert.match(schedule, /clientDeviceId: requestContext\.deviceId/);
  assert.match(schedule, /counselorToken: requestContext\.counselorToken/);
});

test("queued autosave status events are ignored when they belong to another client or session", () => {
  const handler = between(app, "window.addEventListener(\"clinical:client-draft-status\"", "function normalizeName");
  assert.match(handler, /detail\.clientId/);
  assert.match(handler, /detail\.sessionKey/);
  assert.match(handler, /return;/);
  const notify = between(bootstrap, "function notifyClientDraftStatus(level, message, target)", "function bytesToB64");
  assert.match(notify, /clientId: target && target\.clientId/);
  assert.match(notify, /sessionKey: target && target\.sessionKey/);
});

test("autosave code changes invalidate cached app and bootstrap scripts", () => {
  assert.match(html, /app-v20261210\.js/);
  assert.ok(html.includes("clinical-hub-bootstrap.js?v=11-session15-isolation"));
});
