import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync("worker.js", "utf8");
const start = worker.indexOf("async function handleClinicalSessionSave(");
const end = worker.indexOf("\nasync function handleListSubmittedClients(", start);
assert.ok(start >= 0 && end > start, "clinical session save handler must exist");
const handlerSource = worker.slice(start, end);

async function invokeWithStoredSessions(sessionsRaw) {
  const writes = [];
  const values = new Map([
    ["client:CLI-TEST", JSON.stringify({ clientId: "CLI-TEST", clientName: "Klien Uji" })],
    ["clinical-sessions:CLI-TEST", sessionsRaw],
    ["clinical-profile:CLI-TEST", "{}"]
  ]);
  const sandbox = {
    Date, JSON, Number, Array, String, Math,
    verifyClinicalUnlock: async () => ({ ok: true, counselor: { user: "synthetic-reviewer", role: "counselor" } }),
    validClientId: value => value === "CLI-TEST",
    readJson: async () => ({ body: { label: "Sesi 2", clinicalDraft: { soap: {} } } }),
    jsonResponse: (body, status = 200) => ({ body, status }),
    buildClinicalSessionRevision: (_previous, _payload, _actor, sessionNumber) => ({ sessionNumber, revision: 1 }),
    appendClinicalAudit: async () => {}
  };
  vm.runInNewContext(handlerSource + "\nglobalThis.invoke = handleClinicalSessionSave;", sandbox);
  const env = {
    ASESMEN_KV: {
      get: async key => values.has(key) ? values.get(key) : null,
      put: async (key, value) => { writes.push({ key, value }); values.set(key, value); }
    }
  };
  const result = await sandbox.invoke({}, env, "CLI-TEST", 2);
  return { result, writes };
}

test("corrupt stored clinical session JSON fails closed without overwriting history", async () => {
  const { result, writes } = await invokeWithStoredSessions("{invalid-json");
  assert.equal(result.status, 500);
  assert.match(result.body.message, /Riwayat sesi tersimpan tidak dapat dibaca/);
  assert.deepEqual(writes, []);
});

test("non-array stored clinical session data fails closed without overwriting history", async () => {
  const { result, writes } = await invokeWithStoredSessions(JSON.stringify({ sessionNumber: 1 }));
  assert.equal(result.status, 500);
  assert.match(result.body.message, /Format riwayat sesi tersimpan tidak valid/);
  assert.deepEqual(writes, []);
});

test("valid stored clinical session arrays remain writable", async () => {
  const { result, writes } = await invokeWithStoredSessions("[]");
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.ok(writes.some(write => write.key === "clinical-sessions:CLI-TEST"));
});
