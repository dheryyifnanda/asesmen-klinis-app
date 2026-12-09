const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const worker = fs.readFileSync("worker.js", "utf8");

function extractFunction(name) {
  const start = worker.indexOf("async function " + name + "(");
  assert.notEqual(start, -1, "missing function " + name);
  const end = worker.indexOf("\n}", start);
  assert.notEqual(end, -1, "unterminated function " + name);
  return worker.slice(start, end + 2);
}

function runtime(extra = {}) {
  const sandbox = {
    jsonResponse: (body, status = 200) => ({ body, status }),
    authenticateCounselor: async () => ({ user: "reviewer-1", role: "counselor" }),
    validClientId: (value) => /^CLI-[A-Z0-9-]{3,80}$/.test(value || ""),
    ...extra
  };
  vm.runInNewContext(extractFunction("appendClinicalAudit") + "\n" + extractFunction("handleGetClinicalAudit"), sandbox);
  return sandbox;
}

test("audit append preserves existing entries and appends the newest event", async () => {
  const writes = [];
  const existing = [{ at: "2026-12-08T00:00:00.000Z", actor: "reviewer", action: "previous", fields: [] }];
  const env = { ASESMEN_KV: {
    get: async () => JSON.stringify(existing),
    put: async (key, value) => writes.push({ key, value })
  }};
  await runtime().appendClinicalAudit(env, "CLI-TEST-001", { user: "reviewer-2" }, "new_action", ["sesi1"]);
  assert.equal(writes.length, 1);
  const saved = JSON.parse(writes[0].value);
  assert.equal(saved.length, 2);
  assert.equal(saved[0].action, "new_action");
  assert.equal(saved[1].action, "previous");
});

test("audit append fails closed and never overwrites malformed audit storage", async () => {
  let writes = 0;
  const env = { ASESMEN_KV: {
    get: async () => "{malformed-json",
    put: async () => { writes += 1; }
  }};
  await assert.rejects(
    runtime().appendClinicalAudit(env, "CLI-TEST-002", { user: "reviewer" }, "new_action", []),
    (error) => error && error.name === "SyntaxError"
  );
  assert.equal(writes, 0);
});

test("audit append rejects a non-array audit record without replacing it", async () => {
  let writes = 0;
  const env = { ASESMEN_KV: {
    get: async () => JSON.stringify({ action: "not-an-array" }),
    put: async () => { writes += 1; }
  }};
  await assert.rejects(
    runtime().appendClinicalAudit(env, "CLI-TEST-003", { user: "reviewer" }, "new_action", []),
    /CLINICAL_AUDIT_STORE_INVALID/
  );
  assert.equal(writes, 0);
});

test("audit read returns service unavailable instead of a misleading empty history on corruption", async () => {
  const env = { ASESMEN_KV: { get: async () => "{malformed-json" } };
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-004");
  const result = await runtime().handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.status, 503);
  assert.equal(result.body.ok, false);
  assert.equal(result.body.code, "CLINICAL_AUDIT_STORE_UNAVAILABLE");
  assert.match(result.body.message, /tidak dapat diverifikasi/);
});

test("audit read returns an empty history only when no audit record exists", async () => {
  const env = { ASESMEN_KV: { get: async () => null } };
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-005");
  const result = await runtime().handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.entries.length, 0);
});
