const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const app = fs.readFileSync("app.js", "utf8");
const productionBundle = fs.readFileSync("app-v20261210.js", "utf8");
const start = app.indexOf("async function completeActiveSession()");
const end = app.indexOf("\nfunction updateClientCompletionScreen()", start);
assert.notEqual(start, -1, "questionnaire completion handler must exist");
assert.notEqual(end, -1, "questionnaire completion handler boundary must exist");
const handler = app.slice(start, end);

test("questionnaire completion always releases the submit lock after a failed attempt", () => {
  assert.match(handler, /try\s*\{/);
  assert.match(handler, /catch\s*\(error\)/);
  assert.match(handler, /finally\s*\{/);
  assert.match(handler, /clientSessionCompleting\s*=\s*false/);
  assert.match(handler, /submitButton\.disabled\s*=\s*false/);
});

test("questionnaire completion exposes the server validation error instead of hiding it", () => {
  assert.match(handler, /state\.lastClientSaveError/);
  assert.match(handler, /Kuesioner belum berhasil dikirim/);
  assert.match(handler, /serverConfirmed\s*=\s*true/);
  assert.ok(handler.indexOf("serverConfirmed = true") < handler.indexOf('showView("done")'));
});

test("completion is bound to a known session and a valid client access context", () => {
  assert.match(handler, /SESSION_CONFIG\[activeKey\]/);
  assert.match(handler, /state\.clientShareToken/);
  assert.match(handler, /state\.clientDeviceId/);
  assert.match(handler, /questionnaireCode: state\.questionnaireCode/);
  assert.match(handler, /sessionKey: activeKey,\s*meta: state\.meta/);
  assert.match(handler, /completed:\s*true/);
});

test("the production questionnaire bundle is byte-identical to the reviewed source", () => {
  assert.equal(productionBundle, app);
});
