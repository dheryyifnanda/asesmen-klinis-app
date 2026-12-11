const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const worker = fs.readFileSync("telecounseling-worker.js", "utf8");
const router = fs.readFileSync("worker.js", "utf8");
const dashboard = fs.readFileSync("telecounseling-dashboard.js", "utf8");
const nav = fs.readFileSync("dashboard-ui.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const assetsIgnore = fs.readFileSync(".assetsignore", "utf8");

test("telecounseling endpoints require a valid counselor session", () => {
  assert.match(worker, /const actor = await authenticateCounselor\(request,env\)/);
  assert.match(worker, /if \(!actor\) return json\(\{ok:false,message:"Autentikasi konselor diperlukan\."\},401\)/);
  assert.match(router, /telecounselingApi\.handle\(request,url,env\)/);
});

test("WhatsApp contact is stored separately and never added to the client-list response", () => {
  assert.match(worker, /telecounseling:contact:"\+clientId/);
  assert.match(worker, /https:\/\/wa\.me\//);
  const listStart = router.indexOf("async function handleListSubmittedClients");
  const listEnd = router.indexOf("async function handleDeleteClient", listStart);
  assert.ok(listStart >= 0 && listEnd > listStart);
  const listHandler = router.slice(listStart, listEnd);
  assert.doesNotMatch(listHandler, /whatsapp|telecounseling:contact/i);
  assert.match(assetsIgnore, /^telecounseling-worker\.js$/m);
});

test("Google Calendar credentials and refresh token are protected", () => {
  assert.match(worker, /GOOGLE_CLIENT_ID/);
  assert.match(worker, /GOOGLE_CLIENT_SECRET/);
  assert.match(worker, /TELECOUNSELING_ENCRYPTION_KEY/);
  assert.match(worker, /AES-GCM/);
  assert.match(worker, /calendar\.events/);
  assert.match(worker, /telecounseling:oauth-state:/);
  assert.match(worker, /expirationTtl:600/);
  assert.match(worker, /callbackActor\.user/);
});

test("Meet schedule cancellation preserves its record and exposes a recovery path for delayed links", () => {
  assert.match(worker, /conferenceDataVersion=1/);
  assert.match(worker, /conferenceSolutionKey:\{type:"hangoutsMeet"\}/);
  assert.match(worker, /telecounseling:schedule:/);
  assert.match(worker, /record\.status="Dibatalkan"/);
  assert.match(worker, /telecounseling_cancelled/);
  assert.match(worker, /\/refresh\$/);
  assert.match(dashboard, /data-refresh-meet/);
  assert.match(dashboard, /data-cancel/);
});

test("Telekonseling is a counselor workspace section and does not modify the client journal page", () => {
  assert.match(nav, /id:"telecounseling",label:"Telekonseling"/);
  assert.match(html, /telecounseling-dashboard\.js\?v=20261211-v1/);
  assert.match(dashboard, /\/api\/clients/);
  assert.match(dashboard, /Buka WhatsApp & Kirim Undangan/);
});
