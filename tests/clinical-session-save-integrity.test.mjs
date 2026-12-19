import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync("worker.js", "utf8");
const start = worker.indexOf("async function handleClinicalSessionSave(");
const end = worker.indexOf("\nasync function handleListSubmittedClients(", start);
assert.ok(start >= 0 && end > start, "clinical session save handler must exist");
const handlerSource = worker.slice(start, end);

async function invoke(lockResult) {
  let operation;
  const sandbox = {
    Date, JSON, Number, Array, String, Math,
    verifyClinicalUnlock: async () => ({
      ok: true,
      counselor: { user: "synthetic-reviewer", role: "counselor", profession: "psychologist" }
    }),
    validClientId: value => value === "CLI-SYNTHETIC",
    readJson: async () => ({ body: { label: "Synthetic session", clinicalDraft: { soap: {} } } }),
    jsonResponse: (body, status = 200) => ({ body, status }),
    appendClinicalAudit: async () => {},
    callClientAccessLock: async (clientId, _env, op) => {
      operation = { clientId, ...op };
      return lockResult;
    }
  };
  vm.runInNewContext(handlerSource + "\nglobalThis.invoke = handleClinicalSessionSave;", sandbox);
  const result = await sandbox.invoke({}, {}, "CLI-SYNTHETIC", 14);
  return { result, operation };
}

test("clinical session save routes all sessions through the client-scoped Durable Object", async () => {
  const session = { sessionNumber: 14, revision: 3 };
  const { result, operation } = await invoke({ ok: true, session });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(operation.clientId, "CLI-SYNTHETIC");
  assert.equal(operation.type, "clinical_session_save");
  assert.equal(operation.sessionNumber, 14);
  assert.equal(operation.clientId, operation.clientId);
  assert.equal(operation.counselor.user, "synthetic-reviewer");
});

test("lock/storage failure returns retryable error and does not report a successful save", async () => {
  const { result } = await invoke({ ok: false, reason: "storage_unavailable" });
  assert.equal(result.status, 503);
  assert.equal(result.body.ok, false);
  assert.equal(result.body.code, "CLINICAL_SESSION_SAVE_FAILED");
});

test("Durable Object serializes read-modify-write for all sessions of one client", () => {
  const doStart = worker.indexOf("export class ClientAccessLock");
  const saveStart = worker.indexOf('if (body.type === "clinical_session_save")', doStart);
  const saveEnd = worker.indexOf('const result = await this.ctx.storage.transaction', saveStart);
  assert.ok(doStart >= 0 && saveStart > doStart && saveEnd > saveStart);
  const operation = worker.slice(saveStart, saveEnd);
  assert.match(operation, /this\.ctx\.blockConcurrencyWhile\(async \(\) =>/);
  assert.match(operation, /kv\.get\(sessionsKey\)/);
  assert.match(operation, /kv\.put\(sessionsKey, JSON\.stringify\(sessions\)\)/);
  assert.match(operation, /reason:"invalid_sessions"/);
  assert.match(operation, /clientRaw = await kv\.get\("client:" \+ clientId\)/);
});
