const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const css = fs.readFileSync("counselor-ui-polish.css", "utf8");
const dashboardUiCss = fs.readFileSync("ui-ux-consistency.css", "utf8");
const loginCss = fs.readFileSync("counselor-login-glass.css", "utf8");
const referenceCss = fs.readFileSync("reference-workspace-design.css", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");
const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");
const dashboardRecovery = fs.readFileSync("dashboard-recovery.js", "utf8");

test("final counselor UI override is loaded after all existing theme layers", () => {
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(match => match[1]);
  const polishIndex = links.findIndex(href => href.startsWith("counselor-ui-polish.css?"));
  assert.ok(polishIndex >= 0, "UI stabilization stylesheet must be loaded");
  const loginIndex = links.findIndex(href => href.startsWith("counselor-login-glass.css?"));
  assert.ok(polishIndex >= 0 && loginIndex === links.length - 1 && loginIndex > polishIndex, "Dedicated login glass stylesheet must be loaded last");
  assert.ok(sw.includes("/counselor-ui-polish.css?v=20261214-uiux-v1"), "PWA shell must precache the exact UI stylesheet");
  assert.ok(html.includes("ui-ux-consistency.css?v=20261215-dashboard-repair-v1"), "Dashboard UI consistency stylesheet must be linked");
  assert.ok(sw.includes("/ui-ux-consistency.css?v=20261215-dashboard-repair-v1"), "PWA shell must precache the new visual layer");
  assert.match(sw, /asesmen-klinis-shell-v70-responsive-navigation-repair-/);
  assert.ok(sw.includes("asesmen-klinis-shell-v70-responsive-navigation-repair-"), "Production smoke checks must match the active PWA cache namespace");
  assert.ok(!workflow.includes("asesmen-klinis-shell-v58-sesi25-ssct60-v1-"), "Production smoke checks must not pin the retired cache namespace");
  assert.ok(workflow.includes("counselor-login-glass.css?v=20261216-split-login-v1"), "Production smoke checks must verify the new stylesheet");
  assert.ok(workflow.includes("grid-template-columns:repeat(3,minmax(0,1fr))!important"), "Production smoke checks must verify the mobile navigation layout");
});

test("every first-party stylesheet linked by the app shell is precached at its exact version", () => {
  const stylesheetTags = [...html.matchAll(/<link[^>]*>/gi)].map(match => match[0])
    .filter(tag => /rel=["']stylesheet["']/i.test(tag));
  const stylesheetUrls = stylesheetTags
    .map(tag => tag.match(/href=["']([^"']+)["']/i)?.[1])
    .filter(url => url && !url.startsWith("http"));
  assert.ok(stylesheetUrls.length > 0, "Application stylesheet links must be discoverable");
  for (const url of stylesheetUrls) {
    const cacheUrl = url.startsWith("/") ? url : "/" + url;
    assert.ok(sw.includes(JSON.stringify(cacheUrl)), `PWA shell must precache the exact stylesheet URL: ${cacheUrl}`);
  }
  const loginUrl = stylesheetUrls.findIndex(url => url.startsWith("counselor-login-glass.css?"));
  assert.equal(loginUrl, stylesheetUrls.length - 1, "Login stylesheet must remain the final stylesheet layer");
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

test("counselor login matches split-screen reference and has no clear button", () => {
  assert.ok(!html.includes('<button id="btn-cancel-pin"'), "Clear button must be removed from the login DOM");
  assert.ok(html.includes('<span id="btn-cancel-pin" hidden'), "Only a hidden compatibility anchor remains for the legacy listener");
  assert.ok(html.includes('id="btn-verify-pin"'), "Login action must remain available");
  assert.ok(html.includes('id="btn-toggle-login-password"'), "Password visibility control must remain available");
  assert.ok(loginCss.includes("width:min(82%,530px) !important"));
  assert.ok(loginCss.includes("grid-template-columns:minmax(0,1.04fr) minmax(440px,.96fr)"));
  assert.ok(loginCss.includes("backdrop-filter:none !important"));
  assert.ok(loginCss.includes("@media (max-width:900px)"));
  assert.ok(workflow.includes('<button id="btn-cancel-pin"'), "Production smoke must reject the removed clear button");
  assert.ok(workflow.includes("20261216-split-login-v1"));
  assert.ok(workflow.includes("reference-workspace-design.css?v=20261216-dashboard-fix3"));
  assert.ok(sw.includes("asesmen-klinis-shell-v70-responsive-navigation-repair-"));
});

test("login fields and actions remain responsive without touching authentication logic", () => {
  assert.match(css, /body\.auth-login-active #clinician-auth-box\.login-premium-card/);
  assert.match(loginCss, /grid-template-columns:minmax\(0,1fr\)!important/);
  assert.match(loginCss, /min-height:46px!important/);
  assert.match(loginCss, /@media\(max-width:420px\)/);
  assert.ok(html.includes('id="clinician-username-input"'));
  assert.ok(html.includes('id="clinician-password-input"'));
  assert.ok(html.includes('id="btn-verify-pin"'));
  assert.ok(html.includes('id="btn-toggle-login-password"'));
});


test("final dashboard finish layer stays isolated from login and preserves the established brand", () => {
  assert.ok(!dashboardUiCss.includes("auth-login-active"), "Dashboard finish layer must never target the login screen");
  assert.ok(dashboardUiCss.includes("--ak-ui-purple: #53275F"));
  assert.ok(dashboardUiCss.includes("--ak-ui-blue: #445EB3"));
  assert.ok(dashboardUiCss.includes("background:linear-gradient(135deg,#53275F 0%,#445EB3 100%)!important"));
  assert.ok(dashboardUiCss.includes("min-height:44px!important"));
  assert.ok(dashboardUiCss.includes("input[type=\"checkbox\"]"));
  assert.ok(dashboardUiCss.includes("table tbody tr:hover td"));
  assert.ok(dashboardUiCss.includes("prefers-reduced-motion:reduce"));
});

test("dashboard finishing styles preserve clinical state colors and mobile layout", () => {
  assert.ok(dashboardUiCss.includes(".critical-panel"));
  assert.ok(dashboardUiCss.includes(".warning-box"));
  assert.ok(dashboardUiCss.includes(".status-badge[data-status=\"final\"]"));
  assert.ok(dashboardUiCss.includes("@media (max-width:899px)"));
  assert.ok(dashboardUiCss.includes("#counselor-bottom-nav .dashboard-section-tab[aria-selected=\"true\"]"));
});


test("dashboard visual repair removes closed-drawer blur and fixes compact navigation labels", () => {
  assert.ok(dashboardUiCss.includes("body.counselor-dashboard-active:not(.counselor-drawer-open) .counselor-nav-backdrop"));
  assert.ok(dashboardUiCss.includes("writing-mode:horizontal-tb !important"));
  assert.ok(dashboardUiCss.includes("overflow-x: auto !important"));
  assert.ok(dashboardUiCss.includes("flex:0 0 76px !important"));
  assert.ok(dashboardUiCss.includes("background: #FFFFFF !important"));
  assert.ok(dashboardUiCss.includes("width:44px !important; height:44px !important"));
  assert.ok(!dashboardUiCss.includes("body.auth-login-active"), "Dashboard repair must not target the login view");
});


test("reference-led split login is rendered from real existing authentication elements", () => {
  assert.ok(html.includes('class="login-visual-panel"'));
  assert.ok(html.includes('src="/assets/counseling-illustration.svg"'));
  assert.ok(html.includes('id="clinician-username-input"'));
  assert.ok(html.includes('id="clinician-password-input"'));
  assert.ok(loginCss.includes("grid-template-columns:minmax(0,1.04fr) minmax(440px,.96fr)"));
  assert.ok(loginCss.includes("body.auth-login-active .login-visual-panel"));
  assert.ok(loginCss.includes("@media (max-width:900px)"));
  assert.ok(!loginCss.includes('id="btn-verify-pin"'), "Login styling must not create or replace auth handlers");
});

test("reference lavender workspace uses a left desktop sidebar and readable mobile navigation", () => {
  assert.ok(referenceCss.includes("width:258px !important"));
  assert.ok(referenceCss.includes("margin:0 0 0 258px !important"));
  assert.ok(referenceCss.includes("grid-template-columns:repeat(4,minmax(0,1fr)) !important"));
  assert.ok(referenceCss.includes("writing-mode:horizontal-tb !important"));
  assert.ok(referenceCss.includes("overflow-x:auto !important"));
  assert.ok(referenceCss.includes("#general-ai-assistant-panel"));
  assert.ok(sw.includes("/reference-workspace-design.css?v=20261216-dashboard-fix3"));
  assert.ok(sw.includes("/assets/counseling-illustration.svg"));
});


test("authenticated dashboard hides login artwork and restores tablet landscape sidebar", () => {
  assert.ok(referenceCss.includes("#view-clinician > .login-visual-panel"));
  assert.ok(referenceCss.includes("display:none !important"));
  assert.ok(referenceCss.includes("@media (min-width:600px) and (max-width:1199px) and (orientation:landscape)"));
  assert.ok(referenceCss.includes("width:208px !important"));
  assert.ok(referenceCss.includes("margin:0 0 0 208px !important"));
  assert.ok(referenceCss.includes("writing-mode:horizontal-tb !important"));
  assert.ok(html.includes("reference-workspace-design.css?v=20261216-dashboard-fix3"));
  assert.ok(sw.includes("/reference-workspace-design.css?v=20261216-dashboard-fix3"));
});


test("dashboard recovery does not override desktop or tablet landscape navigation geometry", () => {
  const start = dashboardRecovery.indexOf("function makeStyles()");
  const end = dashboardRecovery.indexOf("function createResultsPanel", start);
  assert.ok(start >= 0 && end > start, "Recovery fallback styles must remain discoverable");
  const recoveryStyles = dashboardRecovery.slice(start, end);
  assert.ok(recoveryStyles.includes("#dashboard-recovery-content"), "Fallback content panel styles must remain available");
  assert.ok(!recoveryStyles.includes("#counselor-bottom-nav"), "Recovery styles must not replace responsive navigation styles");
  assert.ok(!dashboardRecovery.includes('nav.style.setProperty("z-index", "2147482000", "important")'), "Recovery must not force a legacy overlay z-index over the workspace layout");
    "Recovery must not force the navigation into a grid dock with inline !important");
  assert.ok(!dashboardRecovery.includes('nav.style.setProperty("z-index", "2147482000", "important")'), "Recovery must not force a legacy overlay z-index over the workspace layout");
    "Recovery must not force a legacy overlay z-index over the workspace layout");
  assert.ok(html.includes("dashboard-recovery.js?v=20261216-landscape-nav-fix-v7"));
  assert.ok(sw.includes("/dashboard-recovery.js?v=20261216-landscape-nav-fix-v7"));
});
