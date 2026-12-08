const test = require("node:test");
const assert = require("node:assert/strict");

global.window = global;
delete global.ClinicalReportStatusManager;
require("../reportStatusManager.js");

test("loads server status for the selected client and session", async () => {
  const originalFetch = global.fetch;
  let requested = "";
  global.fetch = async (url, options) => {
    requested = String(url);
    assert.equal(options.headers.Authorization, "Bearer token-test");
    return { ok: true, json: async () => ({ ok: true, state: { status: "draft" }, criticalFlags: [], draftAvailable: true }) };
  };
  try {
    const result = await global.ClinicalReportStatusManager.load("CLI-001", "sesi2", "token-test");
    assert.equal(result.state.status, "draft");
    assert.match(requested, /^\/api\/report\?/);
    assert.match(requested, /clientId=CLI-001/);
    assert.match(requested, /sessionKey=sesi2/);
  } finally { global.fetch = originalFetch; }
});

test("finalization sends explicit examiner identity and critical-flag acknowledgement", async () => {
  const originalFetch = global.fetch;
  let body = null;
  let requestedUrl = "";
  global.fetch = async (url, options) => {
    requestedUrl = String(url);
    body = JSON.parse(options.body);
    return { ok: true, json: async () => ({ ok: true, state: { status: "final" } }) };
  };
  try {
    await global.ClinicalReportStatusManager.finalize("CLI-002", "sesi3", "token-test", "Pemeriksa", true);
    assert.equal(requestedUrl, "/api/report");
    assert.equal(body.action, "finalize");
    assert.equal(body.examinerName, "Pemeriksa");
    assert.equal(body.flagAcknowledged, true);
  } finally { global.fetch = originalFetch; }
});

test("server errors retain their code for actionable UI handling", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: false,
    json: async () => ({ ok: false, code: "REPORT_FINAL_LOCKED", message: "Laporan terkunci." })
  });
  try {
    await assert.rejects(
      global.ClinicalReportStatusManager.saveDraft("CLI-003", "sesi1", "token-test"),
      error => error.code === "REPORT_FINAL_LOCKED" && error.message === "Laporan terkunci."
    );
  } finally { global.fetch = originalFetch; }
});
