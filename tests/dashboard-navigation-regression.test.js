const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
const recovery = fs.readFileSync("dashboard-recovery.js", "utf8");
const workspaceCss = fs.readFileSync("clinical-workspace-ui.css", "utf8");
const referenceWorkspaceCss = fs.readFileSync("reference-workspace-design.css", "utf8");
const psychTools = fs.readFileSync("psych-tools-workflow.js", "utf8");

test("counselor dashboard retains all six primary workspaces", () => {
  for (const label of [
    "Ringkasan",
    "Alat Tes Psikologi",
    "Hasil Asesmen",
    "Lembar Kerja Ringkasan",
    "Rekam Klien",
    "Telekonseling",
  ]) assert.ok(dashboard.includes('label:"' + label + '"'), "Missing dashboard tab: " + label);

  for (const id of [
    "clinician-session-access",
    "clinician-documentation",
    "dashboard-summary-view",
    "adult-record-panel",
    "client-summary-menu",
    "client-summary-workspace"
  ]) assert.ok(html.includes('id="' + id + '"'), "Missing workspace node: " + id);

  assert.ok(dashboard.includes("nodes:[summary,journalPanel]"));
  assert.ok(dashboard.includes("nodes:[integratedResultsHost]"));
  assert.doesNotMatch(dashboard,/affirmativeTools|clinician-lgbtq-tools/);
  assert.doesNotMatch(recovery,/clinician-lgbtq-tools|nodes:\[integratedResultsHost, affirmative\]/);
  assert.doesNotMatch(html,/id="clinician-lgbtq-tools"/);
  assert.doesNotMatch(psychTools,/Kuesioner Khusus|data-special-questionnaire|createAndCopySpecialQuestionnaireLink/);
  assert.match(psychTools,/Sesi 1–25 dapat dibagikan secara terpisah\./);
  assert.match(psychTools,/K1 dan K2 tersedia pada bagian Khusus HIV/);
  assert.ok(dashboard.includes("nodes:[clientSummaryMenu,clientSummaryWorkspace]"));
  assert.ok(dashboard.includes("nodes:[adultRecord,documentation]"));
  assert.ok(dashboard.includes('data-overview-section="worksheets"'));
  assert.ok(!dashboard.includes("Agenda konseling"));
  assert.ok(!dashboard.includes("overview-awareness-count"));
  assert.ok(dashboard.includes("nodes:[clientSummaryMenu,clientSummaryWorkspace]"));
  assert.ok(dashboard.includes("nodes:[adultRecord,documentation]"));
  assert.ok(dashboard.includes("panel.appendChild(nav)"));
  assert.ok(dashboard.includes("nodes:[integratedResultsHost]"));
  assert.doesNotMatch(dashboard,/affirmativeTools|clinician-lgbtq-tools/);
  assert.doesNotMatch(recovery,/clinician-lgbtq-tools|nodes:\[integratedResultsHost, affirmative\]/);
  assert.doesNotMatch(html,/id="clinician-lgbtq-tools"/);
  assert.doesNotMatch(psychTools,/Kuesioner Khusus|data-special-questionnaire|createAndCopySpecialQuestionnaireLink/);
  assert.match(psychTools,/Sesi 1–25 dapat dibagikan secara terpisah\./);
  assert.match(psychTools,/K1 dan K2 tersedia pada bagian Khusus HIV/);
  assert.ok(dashboard.includes('id:"documentation",label:"Hasil Asesmen"'));
  assert.doesNotMatch(dashboard,/data-results-tab="psychological"|data-results-tab="research"/);
  assert.doesNotMatch(dashboard,/Hasil Alat Tes Psikologi|Hasil Asesmen Klinis &amp; Psikososial HIV/);
  assert.ok(!dashboard.includes('documentation.classList.add("hidden")'));
  const journalMountAt = dashboard.indexOf("window.ClientJournaling.mountExaminer(journalPanel);");
  const contentAttachAt = dashboard.indexOf("main.replaceChildren(content);");
  assert.ok(contentAttachAt >= 0 && journalMountAt > contentAttachAt, "Jurnaling must mount after its form controls are attached to the live DOM.");
  assert.ok(dashboard.includes('journalPanel.dataset.examinerMounted = "true"'));
  assert.ok(dashboard.includes('"dashboard-section-panel"+(index===0'));
  assert.match(workspaceCss, /body\.counselor-dashboard-active \.dashboard-section-panel\[hidden\]\s*\{\s*display:none!important/);
  assert.match(workspaceCss, /body\.counselor-dashboard-active \.dashboard-section-panel\.is-active:not\(\[hidden\]\)\s*\{\s*display:block!important/);
  assert.match(recovery, /const activePage = existingPages\.find\(page => page\.id === selectedPageId\)/);
  assert.match(recovery, /page\.classList\.toggle\("is-active",active\)/);
  assert.match(recovery, /tab\.setAttribute\("aria-selected",active\?"true":"false"\)/);
  assert.match(dashboard, /page\.hidden=!active/);
  assert.match(dashboard, /page\.setAttribute\("aria-hidden",active\?"false":"true"\)/);
  assert.match(dashboard, /nav\.setAttribute\("role","tablist"\)/);
  assert.match(dashboard, /page\.setAttribute\("aria-labelledby",button\.id\)/);
  assert.match(dashboard, /button\.tabIndex=index===0\?0:-1/);
  assert.match(dashboard, /const activateDashboardSection = selected =>/);
  assert.match(dashboard, /if\(!activeTab\|\|!activePage\)/);
  assert.match(dashboard, /nav\.addEventListener\("keydown"/);
  assert.match(recovery, /page\.hidden=!active/);
  assert.match(recovery, /page\.setAttribute\("aria-hidden",active\?"false":"true"\)/);
  assert.match(recovery, /function setActiveDashboardSection\(nav, content, selected\)/);
  assert.match(recovery, /function ensureDashboardTabSemantics\(nav, content\)/);
  assert.match(recovery, /function bindDashboardKeyboardNavigation\(nav\)/);
  assert.doesNotMatch(recovery, /grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(referenceWorkspaceCss, /width:208px !important/);
  assert.match(referenceWorkspaceCss, /display:flex !important/);
  assert.doesNotMatch(recovery, /grid-template-columns:repeat\(7,minmax\(0,1fr\)\)/);
});

test("desktop and landscape layouts activate below 600 CSS pixels without forcing portrait navigation", () => {
  const fullscreen = fs.readFileSync("dashboard-fullscreen-layout.css", "utf8");
  const drawer = fs.readFileSync("dashboard-drawer-navigation.js", "utf8");
  const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
  const serviceWorker = fs.readFileSync("sw-v11.js", "utf8");
  assert.match(fullscreen, /\(min-width:480px\) and \(orientation:landscape\)/);
  assert.match(fullscreen, /--ak-sidebar:156px/);
  assert.match(drawer, /\(max-width: 899px\) and \(orientation: portrait\), \(max-width: 479px\)/);
  assert.match(dashboard, /\(min-width:480px\) and \(orientation:landscape\)/);
  assert.match(dashboard, /@media\(max-width:899px\) and \(orientation:portrait\), \(max-width:479px\)/);
  assert.equal(manifest.orientation, "any");
  assert.match(html, /dashboard-fullscreen-layout\.css\?v=20261214-fullscreen-v2/);
  assert.match(html, /dashboard-ui\.js\?v=20261216-client-list-mount-v1/);
  assert.match(serviceWorker, /asesmen-klinis-shell-v71-dashboard-layout-data-repair-/);
  assert.match(serviceWorker, /dashboard-drawer-navigation\.js\?v=20261214-landscape-fullscreen-v6/);
});

test("dashboard overview refresh is explicitly triggered after counselor authentication", () => {
  const app = fs.readFileSync("app.js", "utf8");
  assert.match(dashboard, /counselor:dashboard-ready/);
  assert.match(app, /dispatchEvent\(new Event\("counselor:dashboard-ready"\)\)/);
  assert.match(dashboard, /loadSubmittedClients\(\)/);
  assert.ok(dashboard.includes('id="clients-results-status"'), "Overview must mount the client list status element.");
  assert.ok(dashboard.includes('id="clients-results-list"'), "Overview must mount the client list host.");
  assert.ok(dashboard.includes('id="client-result-detail"'), "Overview must mount the client result detail host.");
  assert.match(dashboard, /if\(!detail\)\{console\.error\("Panel detail hasil klien tidak tersedia\."\);return;\}/);
  assert.match(html, /dashboard-landscape-authority\.css\?v=20261216-landscape-authority-v1/);
  const authority = fs.readFileSync("dashboard-landscape-authority.css", "utf8");
  assert.match(authority, /orientation:landscape\) and \(min-width:600px\)/);
  assert.match(authority, /display:flex !important; flex-direction:column !important/);
  assert.match(authority, /width:calc\(100% - var\(--ak-landscape-sidebar\)\)/);
  assert.match(authority, /padding-bottom:24px !important/);
});

test("dashboard and floating AI Copilot scripts remain loaded by the main app", () => {
  assert.match(html, /dashboard-ui\.js\?v=20/);
  assert.match(html, /dashboard-recovery\.js\?v=20261216-landscape-nav-fix-v7/);
  assert.match(html, /assistant-floating\.js\?v=20261212-copilot-v3/);
  assert.match(html, /assistant-floating\.css\?v=20261212-copilot-v3/);
  assert.ok(dashboard.includes('nav.id = "counselor-bottom-nav"'));
  assert.ok(dashboard.includes('nav.dataset.dashboardNavigationBound = "true"'));
  assert.ok(recovery.includes('function bindExistingNavigation(nav, content)'));
  assert.ok(recovery.includes('bindExistingNavigation(nav, content);'));
  assert.ok(recovery.includes('nav.querySelectorAll("[data-section]").length >= 6 && existingPages.length >= 6'));
  assert.ok(!recovery.includes('nav.querySelectorAll("[data-section]").length >= 7'));
});

test("AI Copilot floating launcher is mounted and not removed by dashboard navigation", () => {
  const assistant = fs.readFileSync("assistant-floating.js", "utf8");
  const recovery = fs.readFileSync("dashboard-recovery.js", "utf8");
  assert.ok(assistant.includes('root.id = "general-ai-assistant-root"'));
  assert.ok(assistant.includes('id="general-ai-assistant-toggle"'));
  assert.ok(!dashboard.includes('removeChild(document.getElementById("assistant-floating-button"))'));
  assert.ok(recovery.includes('id:"overview", label:"Ringkasan"'));
  assert.ok(recovery.includes('id:"psych-tests", label:"Alat Tes Psikologi"'));

  assert.ok(recovery.includes("nodes:[summary, journal]"));
  assert.ok(recovery.includes("nodes:[sessionTools]"));
  assert.ok(dashboard.includes("nodes:[summary,journalPanel]"));
  assert.ok(dashboard.includes("nodes:[sessionTools]"));
  assert.ok(!recovery.includes('data-psych-tools-tab="journal"'));
  assert.ok(!dashboard.includes('data-psych-tools-tab="journal"'));
  assert.ok(recovery.includes('id:"documentation", label:"Hasil Asesmen"'));
  assert.ok(recovery.includes('id:"adult-record", label:"Rekam Klien"'));
  assert.ok(recovery.includes('id:"worksheets", label:"Lembar Kerja Ringkasan"'));
  assert.match(dashboard,/dashboardSection:selected/);
  assert.match(dashboard,/restoringDashboardHistory/);
  assert.match(recovery,/restoringFallbackHistory/);
});


test("login copy, generic username hint, legal footer and horizontal back gestures are explicit",()=>{
  assert.ok(html.includes("Masuk ke Workspace Konselor"));
  assert.ok(html.includes("Silakan masukkan kredensial klinis Anda untuk mengakses rekam klien."));
  assert.ok(html.includes('placeholder="Masukkan User"'));
  assert.ok(!html.includes('placeholder="Dhery.Finanda"'));
  assert.ok(html.includes("© 2026 Asesmen Klinis Apps"));
  assert.ok(html.includes("Mendengarkan, Memahami dengan Empati, Mendampingi dengan Integritas"));
  assert.ok(html.includes("Privasi dilindungi."));
  assert.match(html,/overscroll-behavior-x:\s*none/);
  assert.match(html,/touch-action:\s*pan-y pinch-zoom/);
  const app=fs.readFileSync("app.js","utf8");
  assert.match(app,/function installAsesmenAppBackNavigation\(\)/);
  assert.match(app,/Math\.abs\(dx\)<76/);
  assert.match(app,/history\.back\(\)/);
  assert.match(app,/installAsesmenAppBackNavigation\(\);/);
});

test("mobile dashboard navigation keeps readable labels in a six-item navigation dock", () => {
  const copilotCss = fs.readFileSync("assistant-floating.css", "utf8");
  const recovery = fs.readFileSync("dashboard-recovery.js", "utf8");
  assert.match(copilotCss, /@media\(max-width:600px\) and \(orientation:portrait\)/);
  assert.match(copilotCss, /display:flex!important;flex-flow:row nowrap!important/);
  assert.match(copilotCss, /overflow-x:auto!important/);
  assert.match(copilotCss, /scroll-snap-type:x mandatory!important/);
  assert.match(copilotCss, /\.dashboard-nav-label[\s\S]*white-space:normal!important/);
  assert.match(recovery, /dashboard-nav-icon dashboard-recovery-icon/);
  assert.match(recovery, /dashboard-nav-label/);
  assert.match(copilotCss, /\.dashboard-telecounseling-link/);
});
