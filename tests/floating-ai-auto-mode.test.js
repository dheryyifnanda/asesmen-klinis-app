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
  assert.match(ui, /id="gaa-privacy-ack"/);
  assert.match(ui, /mode: "automatic"/);
  assert.match(ui, /const privacyAcknowledged = Boolean\(privacyAcknowledgment && privacyAcknowledgment.checked\)/);
  assert.match(ui, /send\("automatic"\)/);
});

test("floating assistant requires a visible, explicit privacy acknowledgement for every provider request", () => {
  assert.match(ui, /id="gaa-privacy-ack"/);
  assert.match(ui, /!privacyAcknowledgment || !privacyAcknowledgment.checked/);
  assert.match(ui, /Konfirmasi privasi wajib dicentang/);
  assert.match(ui, /const privacyAcknowledged = Boolean\(privacyAcknowledgment && privacyAcknowledgment.checked\)/);
  assert.match(ui, /privacyAcknowledgment.checked = false/);
  assert.match(ui, /privacyAcknowledged,/);
  assert.equal(css.includes(".gaa-privacy{display:none!important}"), false);
  assert.match(css, /\.gaa-toolbar\{display:none!important\}/);
});

test("AI Copilot remains visible for the authenticated counselor shell if storage access is unavailable", () => {
  const start = ui.indexOf("const canShow =");
  const end = ui.indexOf("\n  };", start) + 5;
  assert.ok(start >= 0 && end > start);
  const gate = ui.slice(start, end);
  assert.match(gate, /visible\(view\)/);
  assert.match(gate, /auth\.classList\.contains\("hidden"\)/);
  assert.match(gate, /visible\(dashboard\)/);
  assert.doesNotMatch(gate, /token\(\)/);
  assert.match(ui, /sessionBridge\.getToken\(\)/);
  assert.match(ui, /client-questionnaire-protected/);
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
  const sections = [...dashboard.matchAll(/\{id:"[a-z-]+",label:"[^"]+"/g)];
  assert.equal(sections.length, 6, "Dashboard must retain its six defined navigation sections, including Telekonseling.");
  assert.match(dashboard, /document\.body\.classList\.toggle\("counselor-dashboard-active",authenticated && dashboardVisible\)/);
  assert.match(theme, /grid-template-columns:\s*repeat\(6,minmax\(0,1fr\)\)/, "Six navigation sections must have six available columns.");
  assert.match(theme, /grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(html, /theme-modern-lavender-counselor\.css\?v=20261211-telecounseling-v1/);
  const canonicalNav = theme.slice(theme.indexOf("Canonical counselor navigation: six counselor sections"));
  assert.match(canonicalNav, /position:fixed !important/);
  assert.match(canonicalNav, /left:50% !important/);
  assert.match(canonicalNav, /grid-template-columns:repeat\(6,minmax\(0,1fr\)\) !important/);
  assert.match(canonicalNav, /\.counselor-sidebar-brand \{\s*display:none !important/);
  assert.match(canonicalNav, /\.dashboard-nav-label,[\s\S]*display:none !important/);
  assert.match(canonicalNav, /\.dashboard-nav-label-popup:not\(\[hidden\]\) \{[\s\S]*display:block !important/);
  assert.match(html, /theme-modern-lavender-counselor\.css\?v=20261211-telecounseling-v1/);
  assert.match(html, /assistant-floating\.css\?v=10/);
  const dashboardUi = fs.readFileSync("dashboard-ui.js", "utf8");
  const scopedIconOnlyRule = "@media(max-width:519px) and (orientation:portrait) {\n" +
    "        #counselor-bottom-nav .dashboard-section-tab > span:last-child:not(:first-child) { display:none !important; }\n" +
    "      }";
  assert.ok(dashboardUi.includes(scopedIconOnlyRule), "Icon-only labels must be limited to narrow portrait phones.");
  assert.match(html, /dashboard-ui\.js\?v=20261211-telecounseling-v1/);
});
