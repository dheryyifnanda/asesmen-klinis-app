const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const app = fs.readFileSync("app.js", "utf8");
const productionBundle = fs.readFileSync("app-v20261210.js", "utf8");
const start = app.indexOf("async function completeActiveSession()");
const end = app.indexOf("\nfunction updateClientCompletionScreen()", start);
assert.notEqual(start, -1, "questionnaire completion handler must exist");
assert.notEqual(end, -1, "questionnaire completion handler boundary must exist");
const handler = app.slice(start, end);

test("questionnaire completion always releases the submit lock after a failed attempt", () => {
  assert.match(handler, /try\s*\{/);
  assert.match(handler, /catch\s*\(error\)/);
  assert.match(handler, /finally\s*\{/);
  assert.match(handler, /clientSessionCompleting\s*=\s*false/);
  assert.match(handler, /submitButton\.disabled\s*=\s*false/);
});

test("questionnaire completion exposes the server validation error instead of hiding it", () => {
  assert.match(handler, /state\.lastClientSaveError/);
  assert.match(handler, /Kuesioner belum berhasil dikirim/);
  assert.match(handler, /serverConfirmed\s*=\s*true/);
  assert.ok(handler.indexOf("serverConfirmed = true") < handler.indexOf('showView("done")'));
});

test("completion is bound to a known session and a valid client access context", () => {
  assert.match(handler, /SESSION_CONFIG\[activeKey\]/);
  assert.match(handler, /state\.clientShareToken/);
  assert.match(handler, /state\.clientDeviceId/);
  assert.match(handler, /questionnaireCode: state\.questionnaireCode/);
  assert.match(handler, /sessionKey: activeKey,\s*meta: state\.meta/);
  assert.match(handler, /completed:\s*true/);
});

test("the production questionnaire bundle is byte-identical to the reviewed source", () => {
  assert.equal(productionBundle, app);
});

const bootstrap = fs.readFileSync("clinical-hub-bootstrap.js", "utf8");
test("final completion does not wait for a best-effort server draft request",()=>{
 const start=bootstrap.indexOf("async function flushClientQueueAndWait(context)");
 const end=bootstrap.indexOf("\n  function queueClientSubmission(context)",start);
 assert.ok(start>=0&&end>start);
 const prepare=bootstrap.slice(start,end);
 assert.match(prepare,/clientActiveController\.abort\(\)/);
 assert.match(prepare,/}, 300\)/);
 assert.ok(!prepare.includes("await clientFlushPromise"));
 assert.ok(!prepare.includes("await clientFallbackChain"));
 assert.match(prepare,/The final submission carries the authoritative full answer snapshot/);
});
test("final questionnaire submission has a five-second server acknowledgement deadline",()=>{
 assert.match(app,/saveTimeoutMs = finalSubmission[\s\S]*?Math.max\(1,[\s\S]*?5000/);
 assert.ok(app.includes("window.setTimeout(function () { saveController.abort(); }, saveTimeoutMs)"));
 assert.match(app,/belum mengonfirmasi penyimpanan dalam 5 detik/);
 assert.ok(app.includes("signal: saveController ? saveController.signal : undefined"));
});
test("Worker serializes draft writes against final session completion",()=>{
 const worker=fs.readFileSync("worker.js","utf8");
 assert.match(worker,/client_session_draft_begin/);
 assert.match(worker,/client_session_draft_end/);
 assert.match(worker,/client_session_finalize_begin/);
 assert.match(worker,/client_session_finalize_commit/);
 assert.match(worker,/activeWriters > 0/);
});

test("idempotent final retry repairs the Durable Object lock before acknowledging saved answers",()=>{
 const worker=fs.readFileSync("worker.js","utf8");
 const start=worker.indexOf("if (Array.isArray(record.completedSessions) && record.completedSessions.includes(sessionKey))");
 const end=worker.indexOf('if (accessRole !== "counselor" && incomingClientIdentity)',start);
 assert.ok(start>=0&&end>start);
 const replay=worker.slice(start,end);
 assert.match(replay,/client_session_mark_completed/);
 assert.ok(replay.indexOf("client_session_mark_completed") < replay.indexOf("idempotent:true"));
 assert.match(worker,/body.type === "client_session_mark_completed"/);
 assert.match(worker,/if \(state.completed\) return \{ ok:true, completed:true, idempotent:true \}/);
});
test("encrypted draft synchronization has a bounded network timeout",()=>{
 assert.ok(bootstrap.includes("setTimeout(function () { controller.abort(); }, 20000)"));
 assert.ok(bootstrap.includes("signal: controller ? controller.signal : undefined"));
});
