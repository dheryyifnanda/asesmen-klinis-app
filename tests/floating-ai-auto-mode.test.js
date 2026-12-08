const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const ui = fs.readFileSync("assistant-floating.js", "utf8");
const css = fs.readFileSync("assistant-floating.css", "utf8");
const adapters = fs.readFileSync("assistant-provider-adapters.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");

test("floating assistant exposes only automatic send and clear actions", () => {
  assert.match(ui, /id="gaa-clear"/);
  assert.match(ui, /id="gaa-send"/);
  assert.doesNotMatch(ui, /Bandingkan|Cari Web|gaa-mode-compare|gaa-compare-send|gaa-web-search-send/);
  assert.doesNotMatch(ui, /gaa-privacy-ack|gaa-privacy/);
  assert.match(ui, /mode: "automatic"/);
  assert.match(ui, /privacyAcknowledged: true/);
  assert.match(ui, /send\("automatic"\)/);
});

test("floating assistant privacy acknowledgement remains automatic without taking screen space", () => {
  assert.match(ui, /privacyAcknowledged: true/);
  assert.match(css, /\.gaa-privacy\{display:none!important\}/);
  assert.match(css, /\.gaa-toolbar\{display:none!important\}/);
});

test("automatic provider fallback gives Cloudflare Workers AI up to 28 seconds", () => {
  assert.match(worker, /timeoutMs: provider === "cloudflare" \? 28000 : 20000/);
  assert.match(adapters, /provider === "cloudflare" \? 28000 : 20000/);
  assert.match(adapters, /provider === "cloudflare" && \/timeout\|timed out\|deadline\|exceeded\/i/);
});

test("automatic provider order and server-side privacy gate remain enforced", () => {
  assert.match(worker, /getGeneralAssistantProviderOrder\(env\)/);
  assert.match(worker, /containsPotentialClientData\(messages\)/);
  assert.match(worker, /body\.privacyAcknowledged !== true/);
});

test("mobile AI workspace fills the visual viewport and provides a larger writing area", () => {
  assert.match(css, /@media\(max-width:520px\)[\s\S]*position:fixed;[\s\S]*inset:0;[\s\S]*height:100dvh;[\s\S]*max-height:100dvh/);
  assert.match(css, /height:clamp\(210px,38dvh,420px\)/);
  assert.match(css, /min-height:clamp\(180px,34dvh,360px\)/);
  assert.match(css, /max-height:54dvh/);
  assert.match(css, /font-size:16px/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});
