const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("client summary menu and workspace are mounted into the visible Hasil Asesmen dashboard tab", () => {
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  assert.match(dashboard, /const clientSummaryMenu = document\.getElementById\("client-summary-menu"\)/);
  assert.match(dashboard, /const clientSummaryWorkspace = document\.getElementById\("client-summary-workspace"\)/);
  assert.match(dashboard, /id:"documentation",label:"Hasil Asesmen"[\s\S]*?nodes:\[clientSummaryMenu,clientSummaryWorkspace,documentation\]/);
  assert.match(dashboard, /section\.nodes\.forEach\(node=>\{if\(node\)page\.appendChild\(node\);\}\)/);
});
