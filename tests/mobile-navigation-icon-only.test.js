const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const css = fs.readFileSync("dashboard-drawer-navigation.css", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");
const workspace = fs.readFileSync("counselor-workspace-redesign.js", "utf8");
const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");

test("collapsed mobile navigation is icon-only and drawer labels remain accessible", () => {
  assert.match(css, /dashboard-section-tab > \.dashboard-nav-label[\s\S]*?display:none !important/);
  assert.match(css, /counselor-drawer-open #counselor-bottom-nav[\s\S]*?dashboard-nav-label[\s\S]*?display:block !important/);
  assert.doesNotMatch(workspace, /label\.style\.display/);
  assert.match(dashboard, /button\.setAttribute\("aria-label",section\.label\)/);
  assert.match(html, /dashboard-drawer-navigation\.css\?v=20261214-landscape-fullscreen-v6/);
  assert.match(sw, /dashboard-drawer-navigation\.css\?v=20261214-landscape-fullscreen-v6/);
});


test("collapsed mobile labels are hidden at runtime despite competing workspace CSS", () => {
  const drawer = fs.readFileSync("dashboard-drawer-navigation.js", "utf8");
  assert.match(drawer, /label\.style\.setProperty\("display", "none", "important"\)/);
  assert.match(drawer, /label\.hidden = true/);
  assert.match(drawer, /syncNavLabels\(nav\)/);
  assert.match(drawer, /labelObserver\.observe\(nav, \{ childList: true, subtree: true \}\)/);
});
