const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");

test("production smoke test waits for the new Worker API release on both custom domains", () => {
  assert.match(workflow, /wait_for_api_release\(\)/);
  assert.match(workflow, /for attempt in \$\(seq 1 30\)/);
  assert.match(workflow, /sleep 2/);
  assert.match(workflow, /wait_for_api_release "\$base" "1\.24" "apex domain"/);
  assert.match(workflow, /wait_for_api_release "https:\/\/www\.asesmenklinis\.my\.id" "1\.24" "www domain"/);
  assert.match(workflow, /did not expose API release/);
  assert.doesNotMatch(workflow, /d\.get\("version"\) == "1\.22"/);
});

test("production smoke verifies the exact integrated results scripts and Service Worker cache", () => {
  assert.match(workflow, /dashboard-ui\.js\?v=20261210-results-mount5/);
  assert.match(workflow, /dashboard-recovery\.js\?v=20261210-results-mount5/);
  assert.match(workflow, /summary-journaling-card-v20261210\.js/);
  assert.match(workflow, /client-records-v20261210\.js/);
  assert.match(workflow, /Sesi 4 dapat dibagikan sebagai check-in eksploratif buatan aplikasi/);
  assert.match(workflow, /createAndCopyQuestionnaireLink\("sesi4", true\)/);
  assert.match(workflow, /questionnaire_issue_status/);
  assert.match(workflow, /questionnaire_resolve_status/);
  assert.ok(workflow.includes("$base/sw-v11.js?_deploy=${GITHUB_SHA}"));
  assert.ok(workflow.includes("client-journaling-v20261210.js"));
  assert.ok(workflow.includes('navigator.serviceWorker.register("/sw-v11.js"'));
  assert.match(workflow, /window\.mountIntegratedClientResults\(\)/);
  assert.match(workflow, /window\.mountIntegratedClientResults=start/);
  assert.match(workflow, /typeof state!==\"undefined\"/);
});

test("production smoke verifies optional HIV archive and integrated PDF assets", () => {
  assert.match(workflow, /client-records-v20261210\.js/);
  assert.match(workflow, /integrated_report_js=.*integrated-assessment-report-v20261210\.js/);
  assert.match(workflow, /integrated_report_js=.*integrated-assessment-report-v20261210\.js/);
  assert.match(workflow, /Muat arsip HIV/);
  assert.match(workflow, /consent\.accepted===true/);
});

 
test("production smoke reports the exact failing command instead of an opaque exit code", () => {
  assert.match(workflow, /trap .*Production smoke verification failed.*BASH_COMMAND.* ERR/);
  assert.match(workflow, /set -x/);
});
