const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("Google OAuth scope response is split on whitespace", () => {
  const source = fs.readFileSync("telecounseling-api.js", "utf8");
  assert.ok(
    source.includes('tokens.scope.split(/\\s+/)'),
    "OAuth callback must split the returned scope string on whitespace"
  );

  const scopeResponse = "openid email profile https://www.googleapis.com/auth/calendar.events";
  const grantedScopes = scopeResponse.split(/\s+/);
  assert.ok(grantedScopes.includes("https://www.googleapis.com/auth/calendar.events"));
});

test("counselor booking cards expose the Meet link only when the API returns one", () => {
  const source = fs.readFileSync("telecounseling-ui.js", "utf8");
  assert.ok(source.includes("b.meetUrl ? '<p><a class=\"tc-link\""));
  assert.ok(source.includes('target="_blank" rel="noopener noreferrer">Buka Google Meet</a>'));
  assert.ok(source.includes("b.meetStatus === \"pending\""));
});
