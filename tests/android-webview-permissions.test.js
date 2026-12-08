const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const java = fs.readFileSync("android/app/src/main/java/id/my/asesmenklinis/MainActivity.java", "utf8");
const manifest = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");

test("Android WebView declares camera and microphone runtime permissions as optional hardware", () => {
  assert.match(manifest, /uses-permission android:name="android\.permission\.CAMERA"/);
  assert.match(manifest, /uses-permission android:name="android\.permission\.RECORD_AUDIO"/);
  assert.match(manifest, /uses-feature android:name="android\.hardware\.camera\.any" android:required="false"/);
  assert.match(manifest, /uses-feature android:name="android\.hardware\.microphone" android:required="false"/);
});

test("Android WebView only grants requested camera and microphone resources to trusted HTTPS app origins", () => {
  assert.match(java, /onPermissionRequest\(PermissionRequest request\)/);
  assert.match(java, /onPermissionRequestCanceled\(PermissionRequest request\)/);
  assert.match(java, /isTrustedMediaOrigin\(request\.getOrigin\(\)\)/);
  assert.match(java, /APP_HOST\.equals\(host\) \|\| WWW_HOST\.equals\(host\)/);
  assert.match(java, /PermissionRequest\.RESOURCE_VIDEO_CAPTURE/);
  assert.match(java, /PermissionRequest\.RESOURCE_AUDIO_CAPTURE/);
  assert.match(java, /request\.deny\(\)/);
  assert.match(java, /request\.grant\(resources\)/);
  assert.doesNotMatch(java, /request\.grant\(request\.getResources\(\)\)/);
});

test("Android WebView asks the OS for dangerous permissions before granting web media access", () => {
  assert.match(java, /Manifest\.permission\.CAMERA/);
  assert.match(java, /Manifest\.permission\.RECORD_AUDIO/);
  assert.match(java, /requestPermissions\(missingPermissions\.toArray/);
  assert.match(java, /onRequestPermissionsResult\(int requestCode, String\[\] permissions, int\[\] grantResults\)/);
  assert.match(java, /finishPendingMediaRequest\(\)/);
  assert.match(java, /isTrustedCurrentPage\(\)/);
});
