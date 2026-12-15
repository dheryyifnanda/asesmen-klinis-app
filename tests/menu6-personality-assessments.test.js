const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const worker = fs.readFileSync("worker.js", "utf8");
const assessmentSource = fs.readFileSync("personality-assessments.js", "utf8");
const assessmentClient = fs.readFileSync("personality-assessment-client.js", "utf8");
const assessmentHtml = fs.readFileSync("personality-assessment.html", "utf8");
const menu = fs.readFileSync("psych-tools-workflow.js", "utf8");
const app = fs.readFileSync("app.js", "utf8");

const clientContext = { window: {} };
vm.runInNewContext(assessmentSource, clientContext);
const clientCatalog = clientContext.window.PERSONALITY_ASSESSMENTS;

function extractObject(source, marker, endMarker) {
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, "Missing source marker: " + marker);
  const expressionStart = start + marker.length;
  const end = source.indexOf(endMarker, expressionStart);
  assert.notEqual(end, -1, "Missing source end marker: " + endMarker);
  return vm.runInNewContext(source.slice(expressionStart, end + endMarker.length - 1));
}

const configMarker = "const PERSONALITY_EXPLORATORY_CONFIGS = Object.freeze(";
const configEnd = "\n});";
const serverConfigs = extractObject(worker, configMarker, configEnd);
const moduleIdsMarker = "const PERSONALITY_MODULE_IDS = ";
const moduleIdsStart = worker.indexOf(moduleIdsMarker);
assert.notEqual(moduleIdsStart, -1);
const moduleIdsEnd = worker.indexOf(";", moduleIdsStart);
const moduleIdsExpression = worker.slice(moduleIdsStart + moduleIdsMarker.length, moduleIdsEnd);
const serverModuleIds = vm.runInNewContext(moduleIdsExpression, { PERSONALITY_EXPLORATORY_CONFIGS: serverConfigs });

const moduleIds = ["big5", "hexaco", "via", "attachment", "love-language", "disc"];

test("six exploratory Menu 6 banks have matching client/server dimensions, item counts, reverse keys, and scores", () => {
  assert.deepEqual(Object.keys(clientCatalog).sort(), moduleIds.slice().sort());
  assert.deepEqual(Array.from(serverModuleIds).sort(), ["personality-mbti40"].concat(moduleIds.map(id => "personality-" + id)).sort());

  for (const id of moduleIds) {
    const client = clientCatalog[id];
    const server = serverConfigs[id];
    assert.ok(client, id + " client bank");
    assert.ok(server, id + " server scoring config");
    assert.equal(client.id, id);
    assert.equal(client.items.length, client.itemCount, id + " client item count");
    assert.equal(server.itemCount, client.itemCount, id + " server item count");
    assert.equal(server.moduleId, "personality-" + id, id + " module ID");
    assert.equal(server.dimensions.reduce((sum, dimension) => sum + dimension.count, 0), client.itemCount, id + " dimension coverage");
    assert.equal(client.dimensions.length, server.dimensions.length, id + " dimension count");

    for (const dimension of server.dimensions) {
      const clientDimension = client.dimensions.find(item => item.id === dimension.id);
      assert.ok(clientDimension, id + " dimension " + dimension.id);
      assert.equal(clientDimension.label, dimension.label, id + " dimension label " + dimension.id);
      const segment = client.items.slice(dimension.start, dimension.start + dimension.count);
      assert.equal(segment.length, dimension.count, id + " dimension item count " + dimension.id);
      assert.ok(segment.every(item => item.dimension === dimension.id), id + " contiguous dimension " + dimension.id);
      const clientReverse = segment.map((item, index) => item.reverse ? index : -1).filter(index => index >= 0);
      assert.deepEqual(clientReverse, Array.from(dimension.reverse || []), id + " reverse-key alignment " + dimension.id);
    }

    const answers = Array.from({ length: client.itemCount }, (_, index) => (index * 3) % 5 + 1);
    const scored = clientContext.window.scorePersonalityAssessment(id, answers);
    assert.equal(scored.totalAnswered, client.itemCount, id + " answered count");
    for (const dimension of server.dimensions) {
      const values = answers.slice(dimension.start, dimension.start + dimension.count)
        .map((value, index) => (dimension.reverse || []).includes(index) ? 6 - value : value);
      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      const expectedMean = Number(mean.toFixed(2));
      const expectedPercent = Math.round(((mean - 1) / 4) * 100);
      const actual = scored.scores.find(item => item.id === dimension.id);
      assert.ok(actual, id + " scored dimension " + dimension.id);
      assert.equal(actual.mean, expectedMean, id + " mean " + dimension.id);
      assert.equal(actual.scorePercent, expectedPercent, id + " percent " + dimension.id);
    }
    assert.match(client.interpretationNote, /belum memiliki norma populasi/);
  }
});

test("all seven Menu 6 instruments are active with separate link issuance and counselor result retrieval", () => {
  const start = menu.indexOf("const personalityItems = [");
  assert.notEqual(start, -1);
  const end = menu.indexOf("];", start);
  assert.notEqual(end, -1);
  const items = vm.runInNewContext(menu.slice(start + "const personalityItems = ".length, end + 1));
  assert.equal(items.length, 7);
  assert.ok(items.every(item => item.active === true));
  assert.deepEqual(Array.from(items, item => item.id), ["mbti40"].concat(moduleIds));
  assert.match(menu, /data\.personalityIssue = item\.id/);
  assert.match(menu, /data\.personalityResults = item\.id/);
  assert.match(menu, /createAndCopyQuestionnaireLink\("personality-" \+ item\.id, true\)/);
  assert.match(menu, /instrumentId=/);
  assert.match(menu, /Lihat Hasil Tersimpan/);
  assert.match(menu, /bank butir orisinal eksploratif aplikasi/);
  assert.match(app, /personality-assessment\.html/);
  assert.match(assessmentHtml, /personality-assessments\.js/);
  assert.match(assessmentHtml, /personality-assessment-client\.js/);
  assert.match(assessmentClient, /\/api\/personality-submission/);
  assert.match(worker, /async function handleSaveExploratoryPersonalitySubmission/);
  assert.match(worker, /async function handleGetPersonalitySubmissions/);
});

test("exploratory module links remain distinct from Sesi 1–25 and require their own signed invitation", () => {
  assert.match(worker, /PERSONALITY_MODULE_IDS\.includes\(type\)/);
  assert.match(worker, /link\\.module !== type/);
  assert.match(worker, /!link\.sessionKey/);
  assert.match(assessmentClient, /signatureDataUrl/);
  assert.match(assessmentClient, /consent/);
  assert.match(assessmentClient, /instrumentId/);
  assert.match(menu, /Tautan .* berhasil dibuat dan disalin/);
});
