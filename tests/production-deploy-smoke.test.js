const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");

test("production smoke test waits for the new Worker API release on both custom domains", () => {
  assert.match(workflow, /wait_for_api_release\(\)/);
  assert.match(workflow, /wait_for_page_content\(\)/);
  assert.doesNotMatch(workflow, /expected_build_id/);
  assert.match(workflow, /for attempt in \$\(seq 1 90\)/);
  assert.match(workflow, /sleep 2/);
  assert.match(workflow, /wait_for_api_release "\$base" "1\.30" "apex domain"/);
  assert.match(workflow, /wait_for_api_release "https:\/\/www\.asesmenklinis\.my\.id" "1\.30" "www domain"/);
  assert.match(workflow, /wait_for_page_content "\$base\/" 'dashboard-fullscreen-layout\.css\?v=20261214-fullscreen-v2'/);
  assert.match(workflow, /wait_for_page_content "\$base\/sw-v11\.js" '\/clinical-workspace-ui\.css\?v=20261213-workspace-v6'/);
  assert.match(workflow, /wait_for_page_content "https:\/\/www\.asesmenklinis\.my\.id\/" 'dashboard-fullscreen-layout\.css\?v=20261214-fullscreen-v2'/);
  assert.match(workflow, /did not expose API release/);
  assert.doesNotMatch(workflow, /d\.get\("version"\) == "1\.22"/);
});

test("production smoke verifies the exact integrated results scripts and Service Worker cache", () => {
  assert.match(workflow, /dashboard-ui\.js\?v=20261214-overview-loading-v2/);
  assert.match(workflow, /dashboard-fullscreen-layout\.css\?v=20261214-fullscreen-v2/);
  assert.match(workflow, /dashboard-fullscreen-layout\.css\?v=20261214-fullscreen-v2.*www_html/);
  assert.match(workflow, /dashboard-recovery\.js\?v=20261213-recovery-navfix-v6/);
  assert.match(workflow, /psych-tools-workflow\.js\?v=menu6-integrated-profile-v1/);
  assert.match(workflow, /Retired special questionnaire UI is still present in production assets/);
  assert.match(workflow, /summary-journaling-card-v20261210\.js/);
  assert.match(workflow, /client-records-v20261210\.js/);
  assert.match(workflow, /Terdapat 25 sesi kuesioner dengan tautan terpisah/);
  assert.match(workflow, /createAndCopyQuestionnaireLink\(item.key, true\)/);
  assert.ok(workflow.includes("grep -Fq '2[0-5]' <<< \"$workflow_js\""));
  assert.ok(workflow.includes("grep -Fq 'KSD-24' <<< \"$workflow_js\""));
  assert.match(workflow, /questionnaire_issue_status/);
  assert.match(workflow, /questionnaire_resolve_status/);
  assert.match(workflow, /wait_for_page_content "\$base\/sw-v11\.js"/);
  assert.ok(workflow.includes("client-journaling-v20261210.js"));
  assert.match(workflow, /session18-self-protection-instruments\.js\?v=20261212-sesi18-v1/);
  assert.ok(workflow.includes("session19-sleep-recovery-instruments.js?v=20261212-sesi19-v1"));
  assert.ok(workflow.includes("session20-grief-adaptation-instruments.js?v=20261212-sesi20-v1"));
  assert.ok(workflow.includes("session22-meaning-values-purpose-instruments.js?v=20261213-sesi22-v1"));
  assert.ok(workflow.includes("session23-digital-wellbeing-instruments.js?v=20261213-sesi23-v1"));
  assert.ok(workflow.includes("session24-social-welfare-instruments.js?v=20261213-sesi24-v1"));
  assert.ok(workflow.includes("session25-narrative-exploration.js?v=20261214-sesi25-v2"));
  assert.ok(workflow.includes("session25-clinical-instruments.js?v=20261215-sesi25-ssct60-v1"));
  assert.ok(workflow.includes("session24-social-welfare-instruments.js?v=20261213-sesi24-v1"));
  assert.match(workflow, /25 ordered sessions, 73 instruments, 1572 prompts/);
  assert.match(workflow, /printf '%s' "\$session21_instruments_js" > \/tmp\/production-session21-instruments\.js/);
  assert.match(workflow, /printf '%s' "\$session25_instruments_js" > \/tmp\/production-session25-instruments\.js/);
  assert.match(workflow, /asesmen-klinis-shell-v63-menu6-integrated-profile-/);
  assert.ok(workflow.includes("counselor-login-glass.css?v=20261214-login-glass-v1"));
  assert.ok(workflow.includes("grid-template-columns:repeat(3,minmax(0,1fr))!important"));
  assert.ok(workflow.includes('navigator.serviceWorker.register("/sw-v11.js"'));
  assert.match(workflow, /window\.mountIntegratedClientResults\(\)/);
  assert.match(workflow, /window\.mountIntegratedClientResults=start/);
  assert.match(workflow, /typeof state!==\"undefined\"/);
});

test("production smoke verifies compact glass login and removal of the clear button", () => {
  assert.ok(workflow.includes("width:min(100%,400px)!important"));
  assert.ok(workflow.includes("backdrop-filter:blur(24px) saturate(160%)!important"));
  assert.ok(workflow.includes('<button id="btn-cancel-pin"'));
  assert.ok(workflow.includes("asesmen-klinis-shell-v63-menu6-integrated-profile-"));
  assert.ok(workflow.includes("counselor-login-glass.css?v=20261214-login-glass-v1"));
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

const html = fs.readFileSync("index.html", "utf8");
const serviceWorker = fs.readFileSync("sw-v11.js", "utf8");
const personalityAssessmentHtml = fs.readFileSync("personality-assessment.html", "utf8");
const personalityAssessments = fs.readFileSync("personality-assessments.js", "utf8");
const personalityAssessmentClient = fs.readFileSync("personality-assessment-client.js", "utf8");

test("Menu 6 activates seven modules and exposes the integrated counselor profile", () => {
  assert.ok(workflow.includes("psych-tools-workflow.js?v=menu6-integrated-profile-v1"));
  assert.ok(workflow.includes("Bangun Profil Terintegrasi"));
  for (const moduleId of ["personality-big5","personality-hexaco","personality-via","personality-attachment","personality-love-language","personality-disc"]) assert.ok(workflow.includes(moduleId));
  assert.ok(personalityAssessmentHtml.includes("personality-assessments.js?v=menu6-assessments-v1"));
  assert.ok(personalityAssessmentHtml.includes("personality-assessment-client.js?v=menu6-assessments-v2"));
  assert.ok(personalityAssessments.includes("HEXACO-inspired"));
  assert.ok(personalityAssessments.includes("VIA framework-inspired"));
  assert.ok(personalityAssessmentClient.includes("personality-reflection-consent-v1"));
  assert.ok(personalityAssessmentClient.includes("/api/personality-submission"));
  assert.ok(serviceWorker.includes("/personality-assessment.html"));
  assert.ok(serviceWorker.includes("/personality-assessments.js?v=menu6-assessments-v1"));
  assert.ok(serviceWorker.includes("/personality-assessment-client.js?v=menu6-assessments-v2"));
  assert.ok(workflow.includes("personality_assessment_html"));
  assert.ok(workflow.includes("personality_assessments_js"));
  assert.ok(workflow.includes("personality_assessment_client_js"));
});

test("Sesi 25 application asset version is consistent across HTML, Service Worker, and production smoke", () => {
  const appSrcStart = html.indexOf('src="app-v20261210.js?v=');
  assert.ok(appSrcStart >= 0, "Sesi 25 app script must be present in index.html");
  const appSrcEnd = html.indexOf('"', appSrcStart + 5);
  const appScriptUrl = html.slice(appSrcStart + 5, appSrcEnd);
  assert.ok(serviceWorker.includes("/" + appScriptUrl), "Service Worker must precache the exact app script URL");
  assert.ok(workflow.includes(appScriptUrl), "Production smoke must request and verify the exact app script URL");
  assert.ok(html.includes("session25-trauma-instruments.js?v=20261215-sesi25-explicit-skip-v2"));
  assert.ok(html.includes("session25-clinical-instruments.js?v=20261215-sesi25-ssct60-v1"));
  assert.ok(html.includes("session25-narrative-exploration.js?v=20261214-sesi25-v2"));
  assert.ok(html.includes("communication-instruments.js?v=20261212-sesi16-v1"));
  assert.ok(html.includes("cognitive-instruments.js?v=20261212-sesi16-v1"));
  assert.ok(html.includes("session25-narrative-exploration.js?v=20261214-sesi25-v2"));
  assert.ok(serviceWorker.includes("/session25-trauma-instruments.js?v=20261215-sesi25-explicit-skip-v2"));
  assert.ok(serviceWorker.includes("/session25-clinical-instruments.js?v=20261215-sesi25-ssct60-v1"));
  assert.ok(serviceWorker.includes("/session25-narrative-exploration.js?v=20261214-sesi25-v2"));
  assert.ok(serviceWorker.includes("/communication-instruments.js?v=20261212-sesi16-v1"));
  assert.ok(serviceWorker.includes("/cognitive-instruments.js?v=20261212-sesi16-v1"));
  assert.ok(serviceWorker.includes("/session25-narrative-exploration.js?v=20261214-sesi25-v2"));
});
