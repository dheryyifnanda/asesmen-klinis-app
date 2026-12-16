const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const java = fs.readFileSync("android/app/src/main/java/id/my/asesmenklinis/MainActivity.java", "utf8");
const manifest = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");

test("Android WebView grants camera and microphone only to Jitsi after Android runtime consent", () => {
  assert.match(manifest, /android\\.permission\\.CAMERA/);
  assert.match(manifest, /android\\.permission\\.RECORD_AUDIO/);
  assert.match(java, /private boolean isAllowedMediaOrigin\\(Uri origin\\)/);
  assert.match(java, /"meet\\.jit\\.si"/);
  assert.match(java, /request\\.grant\\(approved\\.toArray\\(new String\\[0\\]\\)\\)/);
  assert.match(java, /requestPermissions\\(permissions\\.toArray\\(new String\\[0\\]\\), MEDIA_PERMISSION_REQUEST\\)/);
  assert.match(java, /pending\\.deny\\(\\)/);
  assert.match(java, /checkSelfPermission\\(android\\.Manifest\\.permission\\.CAMERA\\)/);
  assert.match(java, /checkSelfPermission\\(android\\.Manifest\\.permission\\.RECORD_AUDIO\\)/);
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
