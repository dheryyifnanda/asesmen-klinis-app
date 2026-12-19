import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { buildClinicalSessionRevision } from "../clinical-session-history.js";

const worker = fs.readFileSync("worker.js", "utf8");
const handlerStart = worker.indexOf("async function handleClinicalSessionSave(");
const handlerEnd = worker.indexOf("\nasync function handleListSubmittedClients(", handlerStart);
assert.ok(handlerStart >= 0 && handlerEnd > handlerStart, "clinical session save handler must exist");
const handlerSource = worker.slice(handlerStart, handlerEnd);

const doStart = worker.indexOf("export class ClientAccessLock");
const saveStart = worker.indexOf('if (body.type === "clinical_session_save")', doStart);
const saveEnd = worker.indexOf("const result = await this.ctx.storage.transaction", saveStart);
assert.ok(doStart >= 0 && saveStart > doStart && saveEnd > saveStart, "Durable Object save branch must exist");
const doSaveBranch = worker.slice(saveStart, saveEnd);

async function invokeHandler(lockResult) {
  let call;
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
      call = { clientId, op };
      return lockResult;
    }
  };
  vm.runInNewContext(handlerSource + "\nglobalThis.invoke = handleClinicalSessionSave;", sandbox);
  return { result: await sandbox.invoke({}, {}, "CLI-SYNTHETIC", 14), call };
}

function makeDurableObjectHarness() {
  const values = new Map([
    ["client:CLI-SYNTHETIC", JSON.stringify({ clientId: "CLI-SYNTHETIC" })],
    ["clinical-sessions:CLI-SYNTHETIC", "[]"],
    ["clinical-profile:CLI-SYNTHETIC", "{}"]
  ]);
  let queue = Promise.resolve();
  const kv = {
    async get(key) {
      await new Promise(resolve => setTimeout(resolve, 3));
      return values.has(key) ? values.get(key) : null;
    },
    async put(key, value) {
      await new Promise(resolve => setTimeout(resolve, 3));
      values.set(key, value);
    }
  };
  const ctx = {
    blockConcurrencyWhile(fn) {
      const next = queue.then(fn);
      queue = next.catch(() => {});
      return next;
    }
  };
  const sandbox = { Date, JSON, Number, Array, String, Math, Response, buildClinicalSessionRevision };
  vm.runInNewContext(
    "async function dispatch(body) { " + doSaveBranch +
    " return { ok:false, reason:'unhandled' }; } globalThis.dispatch = dispatch;",
    sandbox
  );
  const instance = { ctx, env: { ASESMEN_KV: kv } };
  return {
    async save(sessionNumber, payload) {
      return await sandbox.dispatch.call(instance, {
        type: "clinical_session_save",
        clientId: "CLI-SYNTHETIC",
        sessionNumber,
        payload: { label: "Sesi " + sessionNumber, clinicalDraft: { soap: { S: payload } } },
        counselor: { user: "synthetic-reviewer", role: "counselor", profession: "psychologist" },
        now: Date.now()
      });
    },
    readSessions() { return JSON.parse(values.get("clinical-sessions:CLI-SYNTHETIC")); }
  };
}

test("handler routes clinical session writes through the client-scoped Durable Object", async () => {
  const { result, call } = await invokeHandler({ ok: true, session: { sessionNumber: 14, revision: 3 } });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(call.clientId, "CLI-SYNTHETIC");
  assert.equal(call.op.type, "clinical_session_save");
  assert.equal(call.op.clientId, "CLI-SYNTHETIC");
  assert.equal(call.op.sessionNumber, 14);
  assert.equal(call.op.counselor.user, "synthetic-reviewer");
});

test("lock/storage failure is retryable and never reported as a successful save", async () => {
  const { result } = await invokeHandler({ ok: false, reason: "storage_unavailable" });
  assert.equal(result.status, 503);
  assert.equal(result.body.ok, false);
  assert.equal(result.body.code, "CLINICAL_SESSION_SAVE_FAILED");
});

test("parallel saves to different sessions preserve both snapshots", async () => {
  const harness = makeDurableObjectHarness();
  const [a, b] = await Promise.all([
    harness.save(14, "session-14-note"),
    harness.save(15, "session-15-note")
  ]);
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  const sessions = harness.readSessions();
  assert.deepEqual(sessions.map(item => item.sessionNumber), [14, 15]);
  assert.equal(sessions.find(item => item.sessionNumber === 14).clinicalDraft.soap.S, "session-14-note");
  assert.equal(sessions.find(item => item.sessionNumber === 15).clinicalDraft.soap.S, "session-15-note");
});

test("parallel edits to one session produce monotonic revisions without losing either revision", async () => {
  const harness = makeDurableObjectHarness();
  const [a, b] = await Promise.all([
    harness.save(16, "edit-A"),
    harness.save(16, "edit-B")
  ]);
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  const [saved] = harness.readSessions();
  assert.equal(saved.revision, 2);
  assert.equal(saved.revisionHistory.length, 1);
  assert.equal(saved.revisionHistory[0].revision, 1);
  assert.ok(["edit-A", "edit-B"].includes(saved.clinicalDraft.soap.S));
  assert.ok(["edit-A", "edit-B"].includes(saved.revisionHistory[0].snapshot.clinicalDraft.soap.S));
  assert.notEqual(saved.clinicalDraft.soap.S, saved.revisionHistory[0].snapshot.clinicalDraft.soap.S);
});
