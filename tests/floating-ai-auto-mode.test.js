const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const ui = fs.readFileSync("assistant-floating.js", "utf8");
const css = fs.readFileSync("assistant-floating.css", "utf8");
const adapters = fs.readFileSync("assistant-provider-adapters.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");

test("floating assistant exposes only automatic send and clear actions", () => {
  assert.match(ui, /id="gaa-clear"/);
  assert.match(ui, /id="gaa-send"/);
  assert.doesNotMatch(ui, /Bandingkan|Cari Web|gaa-mode-compare|gaa-compare-send|gaa-web-search-send/);
  assert.doesNotMatch(ui, /gaa-privacy-ack|gaa-privacy/);
  assert.match(ui, /mode: "automatic"/);
  assert.match(ui, /privacyAcknowledged: true/);
  assert.match(ui, /send\("automatic"\)/);
});

test("floating assistant privacy acknowledgement remains automatic without taking screen space", () => {
  assert.match(ui, /privacyAcknowledged: true/);
  assert.match(css, /\.gaa-privacy\{display:none!important\}/);
  assert.match(css, /\.gaa-toolbar\{display:none!important\}/);
});

test("automatic provider fallback gives Cloudflare Workers AI up to 28 seconds", () => {
  assert.match(worker, /timeoutMs: provider === "cloudflare" \? 28000 : 20000/);
  assert.match(adapters, /provider === "cloudflare" \? 28000 : 20000/);
  assert.match(adapters, /provider === "cloudflare" && \/timeout\|timed out\|deadline\|exceeded\/i/);
});

test("automatic provider order and server-side privacy gate remain enforced", () => {
  assert.match(worker, /getGeneralAssistantProviderOrder\(env\)/);
  assert.match(worker, /containsPotentialClientData\(messages\)/);
  assert.match(worker, /body\.privacyAcknowledged !== true/);
});

test("mobile AI workspace fills the visual viewport and provides a larger writing area", () => {
  assert.match(css, /@media\(max-width:520px\)[\s\S]*position:fixed;[\s\S]*inset:0;[\s\S]*height:100dvh;[\s\S]*max-height:100dvh/);
  assert.match(css, /height:clamp\(210px,38dvh,420px\)/);
  assert.match(css, /min-height:clamp\(180px,34dvh,360px\)/);
  assert.match(css, /max-height:54dvh/);
  assert.match(css, /font-size:16px/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});

test("floating AI docks at the lower-right on desktop and landscape while portrait stays above navigation", () => {
  const theme = fs.readFileSync("theme-modern-lavender-counselor.css", "utf8");
  assert.match(ui, /const isDesktop = viewportWidth >= 900/);
  assert.match(ui, /orientation: landscape/);
  assert.match(ui, /if \(!isDesktop && !isLandscapeWorkspace && navRect/);
  assert.match(ui, /root\.style\.setProperty\("right", "18px", "important"\)/);
  assert.match(css, /@media \(min-width:520px\) and \(orientation:landscape\)/);
  assert.match(css, /@media \(min-width:520px\) and \(orientation:landscape\) and \(max-height:700px\)/);
  assert.match(theme, /max-width:899px\) and \(orientation:landscape\)/);
  assert.match(theme, /min-width:900px\) and \(orientation:landscape\)/);
  assert.match(theme, /width:min\(560px,calc\(100vw - 188px\)\)/);
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  const html = fs.readFileSync("index.html", "utf8");
  const sections = [...dashboard.matchAll(/\\{id:"[a-z-]+",label:"[^"]+"/g)];
  assert.equal(sections.length, 5, "Dashboard must retain its five defined navigation sections.");
  assert.match(dashboard, /document\\.body\\.classList\\.toggle\\("counselor-dashboard-active",authenticated && dashboardVisible\\)/);
  assert.doesNotMatch(theme, /grid-template-columns:\\s*repeat\\(6,minmax\\(0,1fr\\)\\)/, "Navigation must not reserve a sixth, empty column.");
  assert.match(theme, /grid-template-columns:repeat\\(5,minmax\\(0,1fr\\)\\)/);
  assert.match(html, /theme-modern-lavender-counselor\\.css\\?v=20261209-modern-lavender-v5/);
  assert.match(html, /assistant-floating\\.css\\?v=8/);
  const dashboardUi = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboardUi, /@media\\(max-width:519px\\) and \\(orientation:portrait\\)[\\s\\S]*display:none !important/);
  assert.doesNotMatch(dashboardUi, /(?<![\\w@])#counselor-bottom-nav \\.dashboard-section-tab > span:last-child:not\\(\\:first-child\\) \\{ display:none !important; \\}/, "Desktop and landscape labels must not be globally hidden.");
  assert.match(html, /dashboard-ui\\.js\\?v=20261209-modern-lavender-v2/);
});
