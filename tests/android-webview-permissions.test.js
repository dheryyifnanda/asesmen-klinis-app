const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const java = fs.readFileSync("android/app/src/main/java/id/my/asesmenklinis/MainActivity.java", "utf8");
const manifest = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");

test("Android WebView does not request camera or microphone permissions", () => {
  assert.doesNotMatch(manifest, /android\.permission\.(CAMERA|RECORD_AUDIO)/);
  assert.doesNotMatch(manifest, /android\.hardware\.(camera|microphone)/);
  assert.doesNotMatch(java, /PermissionRequest|onPermissionRequest|RESOURCE_VIDEO_CAPTURE|RESOURCE_AUDIO_CAPTURE/);
  assert.doesNotMatch(java, /Manifest\.permission\.(CAMERA|RECORD_AUDIO)/);
});

test("Android WebView retains safe browsing and trusted-origin navigation", () => {
  assert.match(java, /setSafeBrowsingEnabled\(true\)/);
  assert.match(java, /MIXED_CONTENT_NEVER_ALLOW/);
  assert.match(java, /APP_HOST\.equals\(host\) \|\| WWW_HOST\.equals\(host\)/);
  assert.match(java, /onReceivedSslError/);
});

const worker = fs.readFileSync("worker.js", "utf8");

test("all Worker responses deny camera and microphone access", () => {
  assert.match(worker, /headers\.set\("Permissions-Policy", "geolocation=\(\)"\)/);
  assert.match(worker, /"Permissions-Policy": "geolocation=\(\)"/);
  assert.doesNotMatch(worker, /Permissions-Policy[^\n]*(?:camera|microphone)/i);
});
