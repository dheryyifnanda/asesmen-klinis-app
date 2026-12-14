const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const css = fs.readFileSync("dashboard-drawer-navigation.css", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");

test("collapsed mobile navigation hides visible labels but retains accessible text and drawer labels", () => {
  assert.match(css, /not\\(\\.counselor-drawer-open\\)[\\s\\S]*?\\.dashboard-nav-label/);
  assert.match(css, /clip:rect\\(0,0,0,0\\)/);
  assert.match(css, /justify-content:center !important/);
  assert.match(css, /inside the open drawer/);
  assert.match(html, /dashboard-drawer-navigation\\.css\\?v=20261214-drawer-v2/);
  assert.match(sw, /dashboard-drawer-navigation\\.css\\?v=20261214-drawer-v2/);
});