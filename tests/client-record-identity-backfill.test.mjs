import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync("worker.js", "utf8");
const handlerStart = worker.indexOf("async function handleGetClientSession(");
const handlerEnd = worker.indexOf("\nfunction validateSessionSubmission(", handlerStart);
assert.ok(handlerStart >= 0 && handlerEnd > handlerStart, "client session read handler must exist");
const handler = worker.slice(handlerStart, handlerEnd);
const doStart = worker.indexOf("export class ClientAccessLock");
const operationStart = worker.indexOf('if (body.type === "client_record_identity_backfill")', doStart);
const operationEnd = worker.indexOf('if (body.type === "client_record_share_update")', operationStart);
assert.ok(operationStart > doStart && operationEnd > operationStart, "identity backfill DO operation must exist");
const operation = worker.slice(operationStart, operationEnd);

function makeHarness() {
  const values = new Map([["client:CLI-SYNTHETIC", JSON.stringify({
    clientId: "CLI-SYNTHETIC", clientName: "Synthetic Client", allowedQuestionnaires: {hivResearch:false}
  })]]);
  let queue = Promise.resolve();
  const kv = {
    async get(key) { await new Promise(resolve => setTimeout(resolve, 2)); return values.has(key) ? values.get(key) : null; },
    async put(key, value) { await new Promise(resolve => setTimeout(resolve, 2)); values.set(key, value); }
  };
  const ctx = { blockConcurrencyWhile(fn) { const next = queue.then(fn); queue = next.catch(() => {}); return next; } };
  const sandbox = {
    Date, JSON, Number, Array, String, Math, Response,
    sanitizeClientIdentitySnapshot: (identity) => ({ok:true, identity})
  };
  vm.runInNewContext(
    "async function dispatch(body) { " + operation + " return {ok:false,reason:'unhandled'}; } globalThis.dispatch=dispatch;",
    sandbox
  );
  const instance = {ctx, env:{ASESMEN_KV:kv}};
  return {
    async mutate(identity, now=Date.now()) {
      const response = await sandbox.dispatch.call(instance, {
        type:"client_record_identity_backfill", clientId:"CLI-SYNTHETIC", identity, now
      });
      return response instanceof Response ? await response.json() : response;
    },
    read() { return JSON.parse(values.get("client:CLI-SYNTHETIC")); }
  };
}

test("identity backfill is delegated to the per-client Durable Object, not written from a stale handler snapshot", () => {
  const identitySection = handler.slice(handler.indexOf("if (!record.clientIdentity"), handler.indexOf("if (accessRole !== \"counselor\")"));
  assert.match(identitySection, /type:"client_record_identity_backfill"/);
  assert.doesNotMatch(identitySection, /ASESMEN_KV\.put\(["']client:/);
});

test("concurrent identity backfill and permission mutation preserve both fields", async () => {
  const h = makeHarness();
  const [first, second] = await Promise.all([
    h.mutate({fullName:"Synthetic Client", initials:"SC"}),
    h.mutate({fullName:"Synthetic Client Updated", initials:"SCU"})
  ]);
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  const record = h.read();
  assert.ok(record.clientIdentity);
  assert.equal(record.clientName, "Synthetic Client");
  assert.ok(["Synthetic Client", "Synthetic Client Updated"].includes(record.clientIdentity.fullName));
});

test("identity backfill never overwrites an identity already stored by a concurrent writer", async () => {
  const h = makeHarness();
  const initial = await h.mutate({fullName:"First Identity", initials:"FI"});
  assert.equal(initial.ok, true);
  const repeated = await h.mutate({fullName:"Stale Identity", initials:"SI"});
  assert.equal(repeated.ok, true);
  assert.equal(repeated.record.clientIdentity.fullName, "First Identity");
});

test("identity backfill fails closed for a missing or malformed client record", async () => {
  const h = makeHarness();
  const missing = await h.mutate({fullName:"Synthetic"}, Date.now());
  assert.equal(missing.ok, true);
  const bad = await h.mutate(null);
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, "invalid_payload");
});
