const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const workflow = fs.readFileSync(".github/workflows/android-apk.yml", "utf8");

test("Android APK workflow uses maintained Node 24-compatible GitHub Actions", () => {
  assert.ok(workflow.includes("actions/checkout@v7"));
  assert.ok(workflow.includes("actions/setup-java@v6"));
  assert.ok(workflow.includes("gradle/actions/setup-gradle@v6"));
  assert.ok(workflow.includes("actions/upload-artifact@v7"));
  assert.doesNotMatch(workflow, /actions\\/(?:checkout|setup-java|upload-artifact)@v4/);
  assert.doesNotMatch(workflow, /gradle\\/actions\\/setup-gradle@v4/);
});
