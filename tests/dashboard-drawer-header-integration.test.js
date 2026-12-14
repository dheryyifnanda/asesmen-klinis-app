const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const drawer = fs.readFileSync("dashboard-drawer-navigation.js", "utf8");
const redesign = fs.readFileSync("counselor-workspace-redesign.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");

test("mobile drawer toggle is inserted beside profile after responsive header relocation", () => {
  assert.match(redesign, /if\(profile\.parentElement!==topbarContent\) topbarContent\.insertBefore\(profile,actions\)/);
  assert.match(drawer, /const headerRow = profile\.parentElement/);
  assert.match(drawer, /headerRow\.insertBefore\(toggle, profile\)/);
  assert.doesNotMatch(drawer, /topActions\.insertBefore\(toggle, profile\)/);
  assert.match(html, /counselor-workspace-redesign\.js[^\n]*\n\s*<script src="dashboard-drawer-navigation\.js/);
  const workspaceCss = fs.readFileSync("counselor-workspace-redesign.css", "utf8");
  assert.match(workspaceCss, /\.counselor-topbar-profile #counselor-display-profession \{[\s\S]*?display:block !important/);
  assert.doesNotMatch(workspaceCss, /\.counselor-topbar-profile #counselor-display-profession \{\s*display:none/);
  assert.match(html, /counselor-workspace-redesign\.css\?v=20261214-profile-profession-v1/);
});