const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const app = fs.readFileSync("app.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
const hub = fs.readFileSync("lgbtq-hiv-awareness-hub.js", "utf8");
const records = fs.readFileSync("client-records.js", "utf8");

test("each questionnaire link retains client identity and receives its own opaque code", () => {
  assert.match(worker, /async function handleCreateQuestionnaireLink/);
  assert.match(worker, /async function handleResolveQuestionnaireLink/);
  assert.match(worker, /questionnaire-link:/);
  assert.match(app, /incomingParams\.get\("q"\)/);
  assert.match(app, /url\.searchParams\.set\("q", data\.code\)/);
  assert.match(app, /X-Questionnaire-Code/);
  assert.match(app, /url\.searchParams\.set\("client", state\.clientId\)/);
  assert.match(app, /url\.searchParams\.set\("q", data\.code\)/);
  assert.match(worker, /questionnaire-link:" \+ codeHash/);
});

test("session links bypass sequential completion and global single-session locking", () => {
  assert.doesNotMatch(worker, /requiredPrevious/);
  assert.match(worker, /questionnaireLink\.sessionKey !== sessionKey/);
  assert.match(app, /state\.questionnaireLink\.sessionKey === sessionKey/);
  assert.doesNotMatch(app, /doneList\.indexOf\("sesi1"\)/);
  assert.match(html, /Salin Link Kuesioner Sesi 3/);
});

test("LGBTQ and HIV awareness and HIV research links are independent", () => {
  assert.match(app, /createAndCopyQuestionnaireLink\(type, true\)/);
  assert.match(worker, /\["affirmative","research"\]/);
  assert.match(worker, /questionnaireLink\.module !== "affirmative"/);
  assert.match(worker, /questionnaireLink\.module !== "research"/);
});

test("only the HIV research link generates the research barcode", () => {
  assert.match(app, /if \(type === "research"\)/);
  assert.match(app, /createAndCopyQuestionnaireLink\("research", true\)/);
  assert.match(html, /id="client-research-qr"/);
  assert.doesNotMatch(app, /renderQuestionnaireQr\("lgbtq-client-qr"/);
});

test("LGBTQ and HIV results are separated from questionnaire menu and have results-only rendering", () => {
  assert.doesNotMatch(hub, /data-open-tab="results"/);
  assert.match(hub, /cfg\.resultsOnly===true\?resultsHtml\(\)/);
  assert.match(dashboard, /Hasil Asesmen Klaster Penelitian HIV, IMS &amp; Sikap Sosial/);
  assert.match(dashboard, /resultsOnly:true/);
});

test("clinical workspace is moved to Rekam Klien and both client lists have direct delete actions", () => {
  assert.match(records, /dashboard-section-adult-record/);
  assert.match(records, /deleteClientFromList\(c\.clientId\)/);
  assert.match(records, /cw-delete-client/);
  assert.match(dashboard, /remove\.textContent="Hapus"/);
  assert.match(dashboard, /method:"DELETE"/);
});

test("clipboard permission failure does not cancel a successfully generated questionnaire link",()=>{
 const block=app.slice(app.indexOf("async function createAndCopyQuestionnaireLink"),app.indexOf("async function requestCounselorLogin"));
 assert.match(block,/try \{ await navigator\.clipboard\.writeText\(value\); copied = true; \}/);
 assert.match(block,/catch \(_\) \{ copied = false; \}/);
 assert.match(block,/Link tersedia di kolom/);
 assert.match(block,/return \{url:value,message:message,type:type\}/);
});
