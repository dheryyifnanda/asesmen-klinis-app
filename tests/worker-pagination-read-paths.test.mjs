import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync("worker.js", "utf8");

function extract(startMarker, endMarker) {
  const start = worker.indexOf(startMarker);
  const end = worker.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, "worker handler markers must exist");
  return worker.slice(start, end);
}

const telehealthSource = extract(
  "async function handleListTelehealthSessions(request, env) {",
  "\nasync function readTelehealthAccess"
);
const personalitySource = extract(
  "async function handleGetPersonalitySubmissions(request,url,env) {",
  "\nasync function handleAllowSession"
);

function telehealthHarness(list) {
  const sandbox = {
    TELEHEALTH_PREFIX: "telehealth-session:",
    authenticateCounselor: async () => ({ user: "synthetic-counselor" }),
    jsonResponse: (body, status = 200) => ({ body, status })
  };
  vm.runInNewContext(
    telehealthSource + "\nglobalThis.invoke = handleListTelehealthSessions;",
    sandbox
  );
  return {
    invoke: () => sandbox.invoke({}, { ASESMEN_KV: { list, get: async key => records.get(key) || null } })
  };
}

const records = new Map();

function personalityHarness(list, values) {
  const sandbox = {
    PERSONALITY_EXPLORATORY_CONFIGS: {},
    authenticateCounselor: async () => ({ user: "synthetic-counselor" }),
    validClientId: value => value === "CLI-PAGINATION-TEST",
    authorizeClientRequest: async () => "counselor",
    appendClinicalAudit: async () => {},
    jsonResponse: (body, status = 200) => ({ body, status })
  };
  vm.runInNewContext(
    personalitySource + "\nglobalThis.invoke = handleGetPersonalitySubmissions;",
    sandbox
  );
  return () => sandbox.invoke(
    {},
    new URL("https://internal.test/api/personality-submissions?clientId=CLI-PAGINATION-TEST&instrumentId=all"),
    { ASESMEN_KV: { list, get: async key => values.get(key) || null } }
  );
}

test("telehealth listing paginates beyond the first 100 keys before selecting the newest 50", async () => {
  records.clear();
  const keys = [];
  for (let i = 0; i < 101; i++) {
    const key = "telehealth-session:session-" + String(i).padStart(3, "0");
    keys.push({ name: key });
    records.set(key, JSON.stringify({
      sessionId: "session-" + i,
      clientId: "CLI-" + i,
      createdBy: "synthetic-counselor",
      expiresAt: 1000 + i
    }));
  }
  const list = async ({ cursor }) => cursor
    ? { keys: keys.slice(100), list_complete: true }
    : { keys: keys.slice(0, 100), list_complete: false, cursor: "page-2" };
  const result = await telehealthHarness(list).invoke();
  assert.equal(result.status, 200);
  assert.equal(result.body.sessions.length, 50);
  assert.equal(result.body.sessions[0].sessionId, "session-100");
  assert.ok(result.body.sessions.some(item => item.sessionId === "session-050"));
});

test("telehealth listing returns 503 when pagination cursor stalls", async () => {
  records.clear();
  let calls = 0;
  const list = async () => {
    calls++;
    return { keys: [], list_complete: false, cursor: "stalled" };
  };
  const result = await telehealthHarness(list).invoke();
  assert.equal(calls, 2);
  assert.equal(result.status, 503);
});

test("personality results paginate beyond 1,000 records before sorting and limiting", async () => {
  const values = new Map();
  const keys = [];
  for (let i = 0; i < 1001; i++) {
    const key = "personality-submission:CLI-PAGINATION-TEST:instrument:" + String(i).padStart(4, "0");
    keys.push({ name: key });
    values.set(key, JSON.stringify({
      id: "submission-" + i,
      completedAt: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString()
    }));
  }
  const list = async ({ cursor }) => cursor
    ? { keys: keys.slice(1000), list_complete: true }
    : { keys: keys.slice(0, 1000), list_complete: false, cursor: "page-2" };
  const result = await personalityHarness(list, values)();
  assert.equal(result.status, 200);
  assert.equal(result.body.submissions.length, 50);
  assert.equal(result.body.submissions[0].id, "submission-1000");
});

test("personality results fail closed on stalled pagination and unreadable records", async () => {
  const values = new Map();
  let calls = 0;
  const stalled = async () => {
    calls++;
    return { keys: [], list_complete: false, cursor: "stalled" };
  };
  const stalledResult = await personalityHarness(stalled, values)();
  assert.equal(calls, 2);
  assert.equal(stalledResult.status, 503);

  const key = "personality-submission:CLI-PAGINATION-TEST:instrument:bad";
  values.set(key, "{invalid-json");
  const unreadableResult = await personalityHarness(
    async () => ({ keys: [{ name: key }], list_complete: true }),
    values
  )();
  assert.equal(unreadableResult.status, 503);
});
