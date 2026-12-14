const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const css = fs.readFileSync("counselor-ui-polish.css", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");
const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");

test("final counselor UI override is loaded after all existing theme layers", () => {
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(match => match[1]);
  const polishIndex = links.findIndex(href => href.startsWith("counselor-ui-polish.css?"));
  assert.ok(polishIndex >= 0, "UI stabilization stylesheet must be loaded");
  assert.ok(polishIndex === links.length - 1, "UI stabilization stylesheet must be the final stylesheet");
  assert.ok(sw.includes("/counselor-ui-polish.css?v=20261214-uiux-v1"), "PWA shell must precache the exact UI stylesheet");
  assert.match(sw, /asesmen-klinis-shell-v59-uiux-stabilization-/);
  assert.ok(workflow.includes("asesmen-klinis-shell-v59-uiux-stabilization-"), "Production smoke checks must match the active PWA cache namespace");
  assert.ok(!workflow.includes("asesmen-klinis-shell-v58-sesi25-ssct60-v1-"), "Production smoke checks must not pin the retired cache namespace");
  assert.ok(workflow.includes("counselor-ui-polish.css?v=20261214-uiux-v1"), "Production smoke checks must verify the new stylesheet");
  assert.ok(workflow.includes("grid-template-columns:repeat(3,minmax(0,1fr))!important"), "Production smoke checks must verify the mobile navigation layout");
});

test("desktop counselor layout uses one consistent 248px sidebar and content offset", () => {
  assert.match(css, /width:calc\(100% - 248px\)!important/);
  assert.match(css, /margin:0 0 0 248px!important/);
  assert.match(css, /width:248px!important/);
  assert.match(css, /@media \(min-width:900px\) and \(max-width:1199px\)/);
  assert.match(css, /width:calc\(100% - 220px\)!important/);
  assert.match(css, /margin-left:220px!important/);
});

test("mobile counselor layout prevents horizontal overflow and retains six readable navigation actions", () => {
  assert.match(css, /overflow-x:clip/);
  assert.match(css, /@media \(max-width:899px\)/);
  assert.match(css, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)!important/);
  assert.match(css, /grid-template-rows:repeat\(2,minmax\(48px,auto\)\)!important/);
  assert.match(css, /calc\(132px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(css, /overflow-wrap:anywhere!important/);
});

test("clinical form controls remain full-width, touch-friendly and keyboard-visible", () => {
  assert.match(css, /#clinician-report-panel input:not\(\[type=checkbox\]\)/);
  assert.match(css, /width:100%!important; max-width:100%!important; min-width:0!important/);
  assert.match(css, /min-height:44px/);
  assert.match(css, /textarea \{ min-height:104px; resize:vertical; \}/);
  assert.match(css, /:focus-visible/);
});

test("login fields and actions remain responsive without touching authentication logic", () => {
  assert.match(css, /body\.auth-login-active #clinician-auth-box\.login-premium-card/);
  assert.match(css, /grid-template-columns:minmax\(0,1fr\)!important/);
  assert.match(css, /grid-template-columns:minmax\(0,\.85fr\) minmax\(0,1\.15fr\)!important/);
  assert.ok(html.includes('id="clinician-username-input"'));
  assert.ok(html.includes('id="clinician-password-input"'));
  assert.ok(html.includes('id="btn-verify-pin"'));
  assert.ok(html.includes('id="btn-toggle-login-password"'));
});
