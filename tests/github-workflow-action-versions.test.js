const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const workflowDirectory = path.join(process.cwd(), ".github", "workflows");
const workflowFiles = fs.readdirSync(workflowDirectory).filter(file => /\.ya?ml$/i.test(file));
const workflows = workflowFiles.map(file => ({
  file,
  content: fs.readFileSync(path.join(workflowDirectory, file), "utf8")
}));

test("all GitHub workflows use maintained Node 24-compatible action majors", () => {
  assert.ok(workflows.length >= 5, "Expected all application workflows to be inspected.");
  const combined = workflows.map(item => item.content).join("\n");
  for (const legacy of [
    "actions/checkout@v4",
    "actions/setup-node@v4",
    "actions/setup-java@v4",
    "actions/upload-artifact@v4",
    "gradle/actions/setup-gradle@v4"
  ]) {
    assert.equal(combined.includes(legacy), false, "Legacy action remains: " + legacy);
  }
});

test("Android build and artifact upload use the maintained action majors", () => {
  const android = workflows.find(item => item.file === "android-apk.yml");
  assert.ok(android, "Android APK workflow must exist.");
  assert.ok(android.content.includes("actions/checkout@v7"));
  assert.ok(android.content.includes("actions/setup-java@v6"));
  assert.ok(android.content.includes("gradle/actions/setup-gradle@v6"));
  assert.ok(android.content.includes("actions/upload-artifact@v7"));
});
