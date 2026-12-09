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

function createAuditNamespace() {
  const stores = new Map();
  let queue = Promise.resolve();
  return {
    idFromName: (name) => name,
    get: (id) => ({
      fetch: async (_url, init) => {
        const body = JSON.parse(init.body);
        let release;
        const previous = queue;
        queue = new Promise((resolve) => { release = resolve; });
        await previous;
        try {
          const store = stores.get(id) || new Map();
          stores.set(id, store);
          if (!store.has("audit-meta")) {
            let sequence = 0;
            for (const entry of (body.seedEntries || []).slice().reverse()) {
              sequence += 1;
              store.set("audit-event:" + String(sequence).padStart(16, "0"), entry);
            }
            store.set("audit-meta", { nextSequence: sequence + 1 });
          }
          if (body.type === "audit_append") {
            const meta = store.get("audit-meta");
            const sequence = meta.nextSequence;
            store.set("audit-event:" + String(sequence).padStart(16, "0"), body.event);
            meta.nextSequence += 1;
            store.set("audit-meta", meta);
            return new Response(JSON.stringify({ ok: true, sequence }), { status: 200 });
          }
          if (body.type === "audit_list") {
            const keys = Array.from(store.keys()).filter((key) => key.startsWith("audit-event:"))
              .sort().reverse().slice(0, body.limit || 100);
            return new Response(JSON.stringify({ ok: true, entries: keys.map((key) => store.get(key)) }), { status: 200 });
          }
          return new Response(JSON.stringify({ ok: false }), { status: 400 });
        } finally {
          release();
        }
      }
    })
  };
}

function runtime(authenticateCounselor = async () => ({ user: "reviewer-1", role: "counselor" })) {
  const sandbox = {
    jsonResponse: (body, status = 200) => ({ body, status }),
    authenticateCounselor,
    validClientId: (value) => /^CLI-[A-Z0-9-]{3,80}$/.test(value || "")
  };
  vm.runInNewContext(
    extractFunction("callClinicalAuditLock") + "\n" +
    extractFunction("readLegacyClinicalAuditSeed") + "\n" +
    extractFunction("appendClinicalAudit") + "\n" +
    extractFunction("handleGetClinicalAudit"),
    sandbox
  );
  return sandbox;
}

function makeEnv(api, getLegacy = async () => null) {
  return {
    ASESMEN_KV: { get: getLegacy, delete: async () => {}, put: async () => {} },
    CLIENT_ACCESS_LOCKS: createAuditNamespace()
  };
}

test("audit append migrates existing entries and preserves newest-first order", async () => {
  const api = runtime();
  const namespace = createAuditNamespace();
  const existing = [{ at: "2026-12-08T00:00:00.000Z", actor: "reviewer", action: "previous", fields: [] }];
  const env = { ASESMEN_KV: { get: async () => JSON.stringify(existing), delete: async () => {}, put: async () => {} }, CLIENT_ACCESS_LOCKS: namespace };
  await api.appendClinicalAudit(env, "CLI-TEST-001", { user: "reviewer-2" }, "new_action", ["sesi1"]);
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-001");
  const result = await api.handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.status, 200);
  assert.equal(result.body.entries.length, 2);
  assert.equal(result.body.entries[0].action, "new_action");
  assert.equal(result.body.entries[1].action, "previous");
});

test("audit append fails closed and never overwrites malformed audit JSON", async () => {
  let writes = 0;
  const env = { ASESMEN_KV: { get: async () => "{malformed-json", put: async () => { writes += 1; } }, CLIENT_ACCESS_LOCKS: createAuditNamespace() };
  await assert.rejects(runtime().appendClinicalAudit(env, "CLI-TEST-002", { user: "reviewer" }, "new_action", []),
    (error) => error && error.name === "SyntaxError");
  assert.equal(writes, 0);
});

test("audit append rejects a non-array legacy record without replacing it", async () => {
  let writes = 0;
  const env = { ASESMEN_KV: { get: async () => JSON.stringify({ action: "not-an-array" }), put: async () => { writes += 1; } }, CLIENT_ACCESS_LOCKS: createAuditNamespace() };
  await assert.rejects(runtime().appendClinicalAudit(env, "CLI-TEST-003", { user: "reviewer" }, "new_action", []),
    /CLINICAL_AUDIT_STORE_INVALID/);
  assert.equal(writes, 0);
});

test("audit read returns 503 instead of a misleading empty history on corruption", async () => {
  const api = runtime();
  const env = { ASESMEN_KV: { get: async () => "{malformed-json", delete: async () => {} }, CLIENT_ACCESS_LOCKS: createAuditNamespace() };
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-004");
  const result = await api.handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.status, 503);
  assert.equal(result.body.code, "CLINICAL_AUDIT_STORE_UNAVAILABLE");
});

test("audit read returns empty history only when no legacy record exists", async () => {
  const api = runtime();
  const env = { ASESMEN_KV: { get: async () => null, delete: async () => {} }, CLIENT_ACCESS_LOCKS: createAuditNamespace() };
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-005");
  const result = await api.handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.status, 200);
  assert.equal(result.body.entries.length, 0);
});

test("audit history retains events beyond the former 100-entry cap", async () => {
  const api = runtime();
  const env = { ASESMEN_KV: { get: async () => null, delete: async () => {} }, CLIENT_ACCESS_LOCKS: createAuditNamespace() };
  for (let i = 0; i < 105; i += 1) await api.appendClinicalAudit(env, "CLI-TEST-006", { user: "reviewer" }, "event_" + i, []);
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-006");
  const result = await api.handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.body.entries.length, 100);
  assert.equal(result.body.entries[0].action, "event_104");
  assert.equal(result.body.entries[99].action, "event_5");
});

test("concurrent audit appends retain every event with unique sequence slots", async () => {
  const api = runtime();
  const env = { ASESMEN_KV: { get: async () => null, delete: async () => {} }, CLIENT_ACCESS_LOCKS: createAuditNamespace() };
  await Promise.all(Array.from({ length: 25 }, (_, i) =>
    api.appendClinicalAudit(env, "CLI-TEST-007", { user: "reviewer" }, "parallel_" + i, [])
  ));
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-007");
  const result = await api.handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.body.entries.length, 25);
  assert.equal(new Set(result.body.entries.map((entry) => entry.action)).size, 25);
});


test("audit read fails closed when the Durable Object is unavailable", async () => {
  const api = runtime();
  const env = {
    ASESMEN_KV: { get: async () => null, delete: async () => {} },
    CLIENT_ACCESS_LOCKS: {
      idFromName: (name) => name,
      get: () => ({ fetch: async () => new Response(JSON.stringify({ ok: false }), { status: 503 }) })
    }
  };
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-008");
  const result = await api.handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.status, 503);
  assert.equal(result.body.code, "CLINICAL_AUDIT_STORE_UNAVAILABLE");
  assert.match(result.body.message, /tidak ditampilkan sebagai riwayat kosong/i);
});

test("audit read rejects unauthenticated requests before accessing storage", async () => {
  const api = runtime(async () => null);
  let storageReads = 0;
  const env = {
    ASESMEN_KV: { get: async () => { storageReads += 1; return null; }, delete: async () => {} },
    CLIENT_ACCESS_LOCKS: {
      idFromName: (name) => name,
      get: () => ({ fetch: async () => { storageReads += 1; return new Response(JSON.stringify({ ok: true, entries: [] })); } })
    }
  };
  const url = new URL("https://example.test/api/clinical-audit?clientId=CLI-TEST-009");
  const result = await api.handleGetClinicalAudit(new Request(url), url, env);
  assert.equal(result.status, 401);
  assert.equal(storageReads, 0);
});
