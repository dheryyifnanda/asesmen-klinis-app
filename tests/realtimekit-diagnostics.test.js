const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const worker = fs.readFileSync("worker.js", "utf8");

test("RealtimeKit failures preserve safe HTTP diagnostics without exposing provider messages or secrets", () => {
  assert.match(worker, /error\.httpStatus = response\.status/);
  assert.match(worker, /error\.providerCodes = providerCodes/);
  assert.match(worker, /payload\.error \? \[payload\.error\]/);
  assert.match(worker, /httpStatus === 401/);
  assert.match(worker, /httpStatus === 403/);
  assert.match(worker, /httpStatus === 404/);
  assert.match(worker, /Token API tidak memiliki izin Realtime atau Realtime Admin/);
  assert.doesNotMatch(worker, /return jsonResponse\(\{[^}]*apiToken/i);
});

test("RealtimeKit invitation failures clean up partial meetings and KV invitation records", () => {
  const start = worker.indexOf("async function handleCreateTelecounselingInvitation");
  const end = worker.indexOf("async function handleListTelecounselingInvitations", start);
  assert.ok(start >= 0 && end > start);
  const handler = worker.slice(start, end);
  assert.match(handler, /if \(invitation\.meetingId\)/);
  assert.match(handler, /status: "INACTIVE"/);
  assert.match(handler, /ASESMEN_KV\.delete\("telecounseling:invitation:" \+ invitationId\)/);
  assert.match(handler, /providerStatus: httpStatus/);
});
