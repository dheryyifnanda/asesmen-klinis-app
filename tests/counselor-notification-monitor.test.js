const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const app = fs.readFileSync("app.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");

function block(startMarker, endMarker) {
  const start = app.indexOf(startMarker);
  const end = app.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, "Missing source block: " + startMarker);
  return app.slice(start, end);
}

test("notification refresh button and accessible last-updated status are present", () => {
  assert.match(html, /id="btn-refresh-counselor-notifications"/);
  assert.match(html, /id="counselor-notification-updated"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(app, /btn-refresh-counselor-notifications/);
});

test("notification fetch is uncached and ignores stale results after counselor token changes", () => {
  const loader = block("async function loadCounselorNotifications()", "\nfunction startCounselorNotificationPolling");
  assert.match(loader, /cache:\s*"no-store"/);
  assert.match(loader, /Authorization:\s*"Bearer "\s*\+\s*requestToken/);
  assert.match(loader, /requestToken !== state\.counselorToken/);
  assert.match(loader, /counselorNotificationLoadInFlight/);
  assert.match(loader, /finally\s*\{\s*counselorNotificationLoadInFlight = false/);
});

test("background refresh runs every 60 seconds only while panel is open and page is visible", () => {
  const polling = block("function startCounselorNotificationPolling()", "\nfunction stopCounselorNotificationPolling");
  assert.match(polling, /setInterval/);
  assert.match(polling, /}, 60000\)/);
  assert.match(polling, /!document\.hidden/);
  assert.match(polling, /!panel\.classList\.contains\("hidden"\)/);
  assert.match(polling, /state\.counselorToken/);
});

test("polling stops on panel close, outside click, hidden page, and counselor logout", () => {
  assert.match(app, /else\s*\{\s*stopCounselorNotificationPolling\(\)/);
  assert.match(app, /panel\.classList\.add\("hidden"\);\s*button\.setAttribute\("aria-expanded", "false"\);\s*stopCounselorNotificationPolling\(\)/);
  assert.match(app, /if \(document\.hidden \|\| !open\) \{\s*stopCounselorNotificationPolling\(\)/);
  const logout = block('el("btn-counselor-logout").addEventListener', '\n  el("btn-counselor-notifications")');
  assert.match(logout, /stopCounselorNotificationPolling\(\)/);
});

test("manual refresh works independently of push permission and no new timer is created per click", () => {
  assert.match(app, /refreshNotificationsButton\.addEventListener\("click", loadCounselorNotifications\)/);
  const start = block("function startCounselorNotificationPolling()", "\nfunction stopCounselorNotificationPolling");
  assert.match(start, /if \(counselorNotificationRefreshTimer !== null\) return/);
});
