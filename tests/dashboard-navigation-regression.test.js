const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");

test("counselor dashboard retains all five primary workspaces", () => {
  for (const label of [
    "Ringkasan",
    "Alat Test Psikologi",
    "LGBTQ+ dan HIV Awareness",
    "Hasil Asesmen",
    "Rekam Klinis"
  ]) assert.ok(dashboard.includes('label:"' + label + '"'), "Missing dashboard tab: " + label);

  for (const id of [
    "clinician-session-access",
    "clinician-documentation",
    "dashboard-summary-view",
    "adult-record-panel",
    "clinician-lgbtq-tools",
    "client-summary-menu",
    "client-summary-workspace"
  ]) assert.ok(html.includes('id="' + id + '"'), "Missing workspace node: " + id);

  assert.ok(dashboard.includes('documentation.classList.add("hidden")'));
  assert.match(dashboard, /page\\.className\\s*=\\s*"dashboard-section-panel"\\s*\\+\\s*\\(index===0/);
});

test("dashboard and floating AI Copilot scripts remain loaded by the main app", () => {
  assert.match(html, /dashboard-ui\.js\?v=18/);
  assert.match(html, /assistant-floating\.js\?v=9/);
  assert.match(html, /assistant-floating\.css\?v=6/);
  assert.ok(dashboard.includes('nav.id = "counselor-bottom-nav"'));
});

test("AI Copilot floating launcher is mounted and not removed by dashboard navigation", () => {
  const assistant = fs.readFileSync("assistant-floating.js", "utf8");
  assert.ok(assistant.includes('root.id = "general-ai-assistant-root"'));
  assert.ok(assistant.includes('id="general-ai-assistant-toggle"'));
  assert.ok(!dashboard.includes('removeChild(document.getElementById("assistant-floating-button"))'));
});
