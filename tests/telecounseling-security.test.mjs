import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync("worker.js", "utf8");

function extractFunction(name) {
  const asyncStart = worker.indexOf("async function " + name + "(");
  const syncStart = worker.indexOf("function " + name + "(");
  const start = asyncStart >= 0 ? asyncStart : syncStart;
  assert.ok(start >= 0, "missing function " + name);
  const next = [
    worker.indexOf("\nasync function ", start + 1),
    worker.indexOf("\nfunction ", start + 1),
    worker.indexOf("\nexport class ", start + 1)
  ].filter(index => index > start).sort((a, b) => a - b)[0];
  return worker.slice(start, next || worker.length);
}

function loadTelecounselingWindow() {
  const runtime = {};
  vm.runInNewContext(extractFunction("telecounselingWindow") +
    "\nglobalThis.telecounselingWindow = telecounselingWindow;", runtime);
  return runtime.telecounselingWindow;
}

function loadAccessLock() {
  const start = worker.indexOf("export class ClientAccessLock {");
  const end = worker.indexOf("\nfunction clientSummaryCleanText", start);
  assert.ok(start >= 0 && end > start, "ClientAccessLock class boundary must exist");
  const classSource = worker.slice(start, end).replace("export class", "class");
  const runtime = { Response, Date, JSON, Number, Array, String, Math, Object };
  vm.runInNewContext(classSource +
    "\nglobalThis.ClientAccessLock = ClientAccessLock;", runtime);
  const values = new Map();
  const storage = {
    async transaction(callback) {
      return callback({
        get: async key => values.get(key),
        put: async (key, value) => { values.set(key, value); },
        delete: async key => { values.delete(key); }
      });
    }
  };
  const instance = new runtime.ClientAccessLock({ storage }, {});
  return { instance, values };
}

async function sendLock(lock, body) {
  const response = await lock.fetch(new Request("https://lock.test/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  }));
  return response.json();
}

test("telecounseling join window opens 10 minutes early and closes 15 minutes after end", () => {
  const check = loadTelecounselingWindow();
  const startsAt = Date.parse("2026-12-10T10:00:00.000Z");
  const endsAt = Date.parse("2026-12-10T11:00:00.000Z");
  const invitation = {
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(endsAt).toISOString()
  };
  assert.equal(check(invitation, startsAt - 10 * 60 * 1000).ok, true);
  assert.equal(check(invitation, startsAt - 10 * 60 * 1000 - 1).ok, false);
  assert.equal(check(invitation, startsAt).ok, true);
  assert.equal(check(invitation, endsAt + 15 * 60 * 1000 - 1).ok, true);
  assert.equal(check(invitation, endsAt + 15 * 60 * 1000).ok, false);
  assert.equal(check({ startsAt: "invalid", endsAt: invitation.endsAt }, startsAt).reason, "invalid");
});

test("Durable Object counts failed OTP attempts and locks after the fifth invalid code", async () => {
  const { instance } = loadAccessLock();
  const now = Date.now();
  const issued = await sendLock(instance, {
    type: "otp_issue", codeHash: "a".repeat(64), expiresAt: now + 60_000
  });
  assert.equal(issued.ok, true);

  for (let attempt = 1; attempt <= 5; attempt++) {
    const result = await sendLock(instance, {
      type: "otp_claim", codeHash: "b".repeat(64),
      claimId: "wrong-" + attempt, now: now + attempt
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, attempt === 5 ? "attempts" : "invalid");
  }
  const blocked = await sendLock(instance, {
    type: "otp_claim", codeHash: "a".repeat(64), claimId: "sixth", now: now + 10
  });
  assert.deepEqual(JSON.parse(JSON.stringify(blocked)), { ok: false, reason: "attempts" });
});

test("OTP claim is single-flight, can be released on transient failure, and is consumed after successful join", async () => {
  const { instance } = loadAccessLock();
  const now = Date.now();
  const codeHash = "c".repeat(64);
  assert.equal((await sendLock(instance, {
    type: "otp_issue", codeHash, expiresAt: now + 60_000
  })).ok, true);

  const claimed = await sendLock(instance, {
    type: "otp_claim", codeHash, claimId: "attempt-1", now
  });
  assert.equal(claimed.ok, true);

  const concurrent = await sendLock(instance, {
    type: "otp_claim", codeHash, claimId: "attempt-2", now: now + 1
  });
  assert.deepEqual(JSON.parse(JSON.stringify(concurrent)), { ok: false, reason: "processing" });

  const released = await sendLock(instance, {
    type: "otp_release", claimId: "attempt-1", now: now + 2
  });
  assert.equal(released.ok, true);
  assert.equal(released.consumed, false);

  assert.equal((await sendLock(instance, {
    type: "otp_claim", codeHash, claimId: "attempt-3", now: now + 3
  })).ok, true);
  const consumed = await sendLock(instance, {
    type: "otp_consume", claimId: "attempt-3", now: now + 4
  });
  assert.equal(consumed.ok, true);
  assert.equal(consumed.consumed, true);

  const replay = await sendLock(instance, {
    type: "otp_claim", codeHash, claimId: "replay", now: now + 5
  });
  assert.deepEqual(JSON.parse(JSON.stringify(replay)), { ok: false, reason: "consumed" });
});

test("OTP revocation and expiry fail closed", async () => {
  const { instance } = loadAccessLock();
  const now = Date.now();
  const codeHash = "d".repeat(64);
  await sendLock(instance, { type: "otp_issue", codeHash, expiresAt: now + 60_000 });
  assert.equal((await sendLock(instance, { type: "otp_revoke" })).revoked, true);
  assert.equal((await sendLock(instance, {
    type: "otp_claim", codeHash, claimId: "revoked", now
  })).reason, "expired");

  await sendLock(instance, { type: "otp_issue", codeHash, expiresAt: now - 1 });
  assert.equal((await sendLock(instance, {
    type: "otp_claim", codeHash, claimId: "expired", now
  })).reason, "expired");
});

test("public invitation lookup exposes schedule only, never client identity or meeting credentials", async () => {
  const get = extractFunction("handleGetTelecounselingInvitation");
  const window = extractFunction("telecounselingWindow");
  const runtime = {
    jsonResponse: (body, status = 200) => new Response(JSON.stringify(body), {
      status, headers: { "content-type": "application/json" }
    })
  };
  vm.runInNewContext(window + "\n" + get +
    "\nglobalThis.handleGetTelecounselingInvitation = handleGetTelecounselingInvitation;", runtime);
  const invitationId = "123e4567-e89b-12d3-a456-426614174000";
  const raw = JSON.stringify({
    id: invitationId, clientId: "CLI-SENSITIVE", meetingId: "MEETING-SECRET",
    startsAt: "2026-12-10T10:00:00.000Z", endsAt: "2026-12-10T11:00:00.000Z",
    status: "active"
  });
  const response = await runtime.handleGetTelecounselingInvitation(
    new URL("https://app.test/api/telecounseling/invitation?invite=" + invitationId),
    { ASESMEN_KV: { get: async key => key === "telecounseling:invitation:" + invitationId ? raw : null } }
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(body.invitation).sort(), ["endsAt", "joinAvailable", "startsAt"]);
  assert.equal(JSON.stringify(body).includes("CLI-SENSITIVE"), false);
  assert.equal(JSON.stringify(body).includes("MEETING-SECRET"), false);
});

test("telecounseling requires explicit client consent, one-time code validation, and non-recorded meeting defaults", () => {
  const create = extractFunction("handleCreateTelecounselingInvitation");
  const join = extractFunction("handleTelecounselingClientJoin");
  const revoke = extractFunction("handleRevokeTelecounselingInvitation");
  assert.match(create, /record_on_start:\s*false/);
  assert.match(create, /live_stream_on_start:\s*false/);
  assert.match(create, /persist_chat:\s*false/);
  assert.match(create, /transcribe_on_end:\s*false/);
  assert.match(create, /summarize_on_end:\s*false/);
  assert.match(join, /parsed\.body && parsed\.body\.consent === true/);
  assert.ok(join.includes(String.raw`\d{8}`), "client access code must require exactly eight digits");
  assert.match(join, /type:\s*"otp_claim"/);
  assert.match(join, /type:\s*"otp_consume"/);
  assert.match(join, /type:\s*"otp_release"/);
  assert.match(revoke, /type:\s*"otp_revoke"/);
});
