const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");

test("production smoke test waits for the new Worker API release on both custom domains", () => {
  assert.match(workflow, /wait_for_api_release\(\)/);
  assert.match(workflow, /for attempt in \$\(seq 1 30\)/);
  assert.match(workflow, /sleep 2/);
  assert.match(workflow, /wait_for_api_release "\$base" "1\.23" "apex domain"/);
  assert.match(workflow, /wait_for_api_release "https:\/\/www\.asesmenklinis\.my\.id" "1\.23" "www domain"/);
  assert.match(workflow, /did not expose API release/);
  assert.doesNotMatch(workflow, /d\.get\("version"\) == "1\.22"/);
});
