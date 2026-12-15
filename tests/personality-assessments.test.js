const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const bankSource = fs.readFileSync("personality-assessments.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(bankSource, sandbox);
const catalog = sandbox.window.PERSONALITY_ASSESSMENTS;
const score = sandbox.window.scorePersonalityAssessment;
const worker = fs.readFileSync("worker.js", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const appBundle = fs.readFileSync("app-v20261210.js", "utf8");
const html = fs.readFileSync("personality-assessment.html", "utf8");
const pageClient = fs.readFileSync("personality-assessment-client.js", "utf8");
const workflow = fs.readFileSync("psych-tools-workflow.js", "utf8");
const index = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");
const mbtiPage = fs.readFileSync("personality.html", "utf8");

test("Menu 6 exposes six separate original exploratory banks with the agreed item counts", () => {
  assert.deepEqual(Object.keys(catalog).sort(), ["attachment","big5","disc","hexaco","love-language","via"].sort());
  const expected = {big5:30,hexaco:36,via:24,attachment:24,"love-language":25,disc:24};
  for (const [id,count] of Object.entries(expected)) {
    assert.equal(catalog[id].items.length, count, id + " item count");
    assert.ok(catalog[id].dimensions.length > 0, id + " dimensions");
    assert.ok(catalog[id].items.every(item => catalog[id].dimensions.some(d => d.id === item.dimension)), id + " item-to-dimension mapping");
    assert.ok(catalog[id].items.every(item => item.text.trim().length > 10), id + " original item wording");
    const normalized = catalog[id].items.map(item => item.text.normalize("NFKC").trim().toLocaleLowerCase("id-ID"));
    assert.equal(new Set(normalized).size, normalized.length, id + " must not repeat item wording");
  }
});

test("Menu 6 descriptive scoring is deterministic and does not create clinical cutoffs", () => {
  for (const [id,instrument] of Object.entries(catalog)) {
    const result = score(id, Array(instrument.items.length).fill(3));
    assert.equal(result.totalAnswered, instrument.items.length);
    assert.equal(result.scores.length, instrument.dimensions.length);
    assert.ok(result.scores.every(item => item.scorePercent === 50 && item.mean === 3));
    assert.match(result.interpretationNote, /Tidak memiliki norma populasi/);
  }
  assert.throws(() => score("big5", Array(29).fill(3)));
  assert.throws(() => score("hexaco", Array(36).fill(6)));
});

test("signed respondent page binds the selected module, consent, and electronic signature", () => {
  assert.ok(html.includes('id="personality-form"'));
  assert.ok(html.includes('id="signature-pad"'));
  assert.ok(html.includes('id="consent"'));
  assert.ok(html.includes("personality-assessments.js?v=menu6-assessments-v1"));
  assert.ok(html.includes("personality-assessment-client.js?v=menu6-assessments-v2"));
  assert.ok(pageClient.includes("declaredModule"));
  assert.ok(pageClient.includes("data.module!==moduleId"));
  assert.ok(pageClient.includes("data.type!==moduleId"));
  assert.ok(pageClient.includes("personality-reflection-consent-v1"));
  assert.ok(pageClient.includes("/api/personality-submission"));
  assert.ok(pageClient.includes('signatureDataUrl:canvas.toDataURL("image/png")'));
  assert.ok(mbtiPage.includes("mbti-instrument.js?v=menu6-mbti40-v3"));
});

test("Worker issues and resolves each Menu 6 module and isolates every submission by instrument ID", () => {
  for (const moduleId of ["personality-mbti40","personality-big5","personality-hexaco","personality-via","personality-attachment","personality-love-language","personality-disc"]) {
    assert.ok(worker.includes(moduleId), moduleId + " Worker allow-list");
  }
  assert.ok(worker.includes("PERSONALITY_EXPLORATORY_CONFIGS"));
  assert.ok(worker.includes("handleSaveExploratoryPersonalitySubmission"));
  assert.ok(worker.includes('const key="personality-submission:"+clientId+":"+instrumentId+":"+codeHash;'));
  assert.ok(worker.includes('instrumentId === "all"'));
  assert.ok(worker.includes('consent.version!=="personality-reflection-consent-v1"'));
  assert.ok(worker.includes('consent.signatureMethod!=="touchscreen-or-pointer"'));
});

test("counselor menu activates all seven modules and the integrated profile view", () => {
  for (const moduleId of ["personality-mbti40","personality-big5","personality-hexaco","personality-via","personality-attachment","personality-love-language","personality-disc"]) assert.ok(workflow.includes(moduleId));
  assert.equal((workflow.match(/active:true/g)||[]).length,7);
  assert.ok(workflow.includes("createAndCopyQuestionnaireLink(item.module, true)"));
  assert.ok(workflow.includes("Bangun Profil Terintegrasi"));
  assert.ok(workflow.includes('instrumentId=all'));
});

test("app and PWA use synchronized integrated-profile assets and a rotated offline cache", () => {
  assert.equal(app,appBundle);
  for (const moduleId of ["personality-big5","personality-hexaco","personality-via","personality-attachment","personality-love-language","personality-disc"]) assert.ok(app.includes(moduleId));
  assert.ok(app.includes("/personality-assessment.html"));
  assert.ok(app.includes('url.searchParams.set("instrument", type.slice("personality-".length))'));
  assert.ok(index.includes("app-v20261210.js?v=menu6-integrated-profile-v1"));
  assert.ok(index.includes("psych-tools-workflow.js?v=menu6-integrated-profile-v1"));
  assert.ok(sw.includes("asesmen-klinis-shell-v63-menu6-integrated-profile-"));
  assert.ok(sw.includes("/personality-assessment.html"));
  assert.ok(sw.includes("/personality-assessments.js?v=menu6-assessments-v1"));
  assert.ok(sw.includes("/personality-assessment-client.js?v=menu6-assessments-v2"));
});
