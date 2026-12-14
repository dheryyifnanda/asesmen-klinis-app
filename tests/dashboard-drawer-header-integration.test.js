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
});