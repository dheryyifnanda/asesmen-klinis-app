const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const drawer = fs.readFileSync("dashboard-drawer-navigation.js", "utf8");
const css = fs.readFileSync("dashboard-drawer-navigation.css", "utf8");
const shell = fs.readFileSync("sw-v11.js", "utf8");
const workspace = fs.readFileSync("counselor-workspace-redesign.js", "utf8");
const dashboardUI = fs.readFileSync("dashboard-ui.js", "utf8");
const stylesheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(match => match[1]);

test("responsive drawer navigation preserves existing dashboard workspaces", () => {
  for (const id of ["overview", "psych-tests", "documentation", "worksheets", "adult-record", "telecounseling"]) {
    assert.ok(fs.readFileSync("dashboard-ui.js", "utf8").includes('id:"' + id + '"'), "Missing workspace " + id);
  }
  assert.match(drawer, /counselor-nav-toggle/);
  assert.match(drawer, /counselor-nav-backdrop/);
  assert.match(drawer, /history\.pushState/);
  assert.match(drawer, /addEventListener\("popstate"/);
  assert.match(drawer, /event\.key === "Escape"/);
  assert.match(drawer, /event\.target\.closest\("#" \+ NAV_ID \+ " \[data-section\]"/);
  assert.match(css, /@media \(max-width:899px\)/);
  assert.match(css, /translateX\(-105%\)/);
  assert.match(css, /counselor-drawer-open #counselor-bottom-nav/);
  assert.match(css, /margin-right:0 !important/);
  assert.match(css, /@media \(orientation:landscape\) and \(min-width:600px\) and \(max-width:1400px\)/);
  assert.match(drawer, /\(max-width: 899px\) and \(orientation: portrait\), \(max-width: 479px\)/);
  assert.match(dashboardUI, /\(min-width:480px\) and \(orientation:landscape\)/);
  assert.match(dashboardUI, /@media\(max-width:899px\) and \(orientation:portrait\), \(max-width:479px\)/);
  assert.match(html, /dashboard-drawer-navigation\.css\?v=20261214-landscape-fullscreen-v6/);
  assert.match(html, /dashboard-drawer-navigation\.js\?v=20261214-landscape-fullscreen-v6/);
  const drawerCssIndex = stylesheets.findIndex(href => href.startsWith("dashboard-drawer-navigation.css?"));
  const polishCssIndex = stylesheets.findIndex(href => href.startsWith("counselor-ui-polish.css?"));
  const loginCssIndex = stylesheets.findIndex(href => href.startsWith("counselor-login-glass.css?"));
  assert.ok(drawerCssIndex > polishCssIndex && drawerCssIndex < loginCssIndex, "Drawer styles must follow dashboard styles while preserving login CSS as the final stylesheet.");
  assert.match(shell, /dashboard-drawer-navigation\.css\?v=20261214-landscape-fullscreen-v6/);
  assert.match(shell, /dashboard-drawer-navigation\.js\?v=20261214-landscape-fullscreen-v6/);
});

test("drawer controls are accessible and do not replace section navigation handlers", () => {
  assert.match(drawer, /aria-controls/);
  assert.match(drawer, /aria-expanded/);
  assert.match(drawer, /nav\.inert = !open/);
  assert.match(drawer, /nav\.dataset\.drawerNavigationReady = "true"/);
  assert.match(drawer, /document\.addEventListener\("click", event =>/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});

test("collapsed mobile menu hides labels and drawer retains readable labels", () => {
  assert.match(css, /dashboard-section-tab > \.dashboard-nav-label[\s\S]*?display:none !important/);
  assert.match(css, /counselor-drawer-open #counselor-bottom-nav[\s\S]*?dashboard-nav-label[\s\S]*?display:block !important/);
  assert.doesNotMatch(workspace, /label\.style\.display/);
  assert.match(dashboardUI, /counselor-dashboard-active:not\(\.counselor-drawer-open\)[\s\S]*?dashboard-nav-label[\s\S]*?display:none !important/);
  assert.match(dashboardUI, /counselor-dashboard-active\.counselor-drawer-open[\s\S]*?dashboard-nav-label[\s\S]*?display:block !important/);
  assert.match(dashboardUI, /aria-label/);
});
