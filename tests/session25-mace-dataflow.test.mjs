import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const read = name => fs.readFileSync(new URL(name, root), "utf8");

function extractFunction(source, name) {
  const asyncStart = source.indexOf("async function " + name + "(");
  const normalStart = source.indexOf("function " + name + "(");
  const start = asyncStart >= 0 ? asyncStart : normalStart;
  assert.ok(start >= 0, name + " must exist");
  const nextNormal = source.indexOf("\nfunction ", start + 10);
  const nextAsync = source.indexOf("\nasync function ", start + 10);
  const candidates = [nextNormal, nextAsync].filter(index => index > start);
  const end = candidates.length ? Math.min(...candidates) : -1;
  assert.ok(end > start, name + " must have a clear function boundary");
  return source.slice(start, end);
}

const browserWindow = {};
const client = new Function(
  "window",
  read("instruments.js") + "\n" +
  read("session25-trauma-instruments.js") + "\n" +
  read("session25-clinical-instruments.js") + "\n" +
  read("session25-narrative-exploration.js") + "\n" +
  "return { INSTRUMENTS, scoring: window.InstrumentScoring };"
)(browserWindow);

const workerSource = read("worker.js");
const server = new Function(
  extractFunction(workerSource, "schemaHasDual") + "\n" +
  extractFunction(workerSource, "validateSessionSubmission") + "\n" +
  extractFunction(workerSource, "calculateServerClinicalScores") + "\n" +
  "return { validate: validateSessionSubmission, calculate: calculateServerClinicalScores };"
)();

function syntheticAnswers() {
  const mace = Array.from({ length: 52 }, (_, index) => {
    if (index < 10) return [3, 4];
    if (index < 20) return [0];
    if (index < 22) return [-1];
    return [2];
  });
  const ceca = Array.from({ length: 68 }, (_, index) => {
    if (index < 2) return 1;
    if (index >= 6 && index <= 37) return 3;
    return 0;
  });
  return {
    "ACE-IQ-ID-29": Array(29).fill(0),
    "MACE-52-WORKING-ID": mace,
    "CECAQ-ID-WORKING": ceca,
    "TAT-ADMIN-20": Array(20).fill(null),
    "SSCT-SACKS-60-ID": Array.from({ length: 60 }, (_, index) => index < 4 ? "Respons sintetis " + (index + 1) : ""),
    "SCT-EKSPLORASI-08": Array.from({ length: 8 }, (_, index) => index < 2 ? "Refleksi sintetis " + (index + 1) : ""),
    "NARASI-TEMATIK-04": Array.from({ length: 4 }, (_, index) => index === 0 ? "Narasi sintetis" : "")
  };
}

test("client scoring accepts complete synthetic ACE-IQ, MACE-52, CECA.Q, SSCT, SCT and narrative responses", () => {
  const answers = syntheticAnswers();
  for (const id of ["ACE-IQ-ID-29", "MACE-52-WORKING-ID", "CECAQ-ID-WORKING", "SSCT-SACKS-60-ID", "SCT-EKSPLORASI-08", "NARASI-TEMATIK-04"]) {
    const result = client.scoring.scoreInstrument(id, answers[id]);
    assert.equal(result.ok, true, id + ": " + result.validation.message);
    assert.equal(result.validation.totalItems, answers[id].length);
    assert.equal(result.validation.missingCount, 0);
    assert.equal(result.validation.invalidCount, 0);
  }
});

test("TAT is excluded from client self-report scoring and remains examiner-administered", () => {
  const tat = client.INSTRUMENTS["TAT-ADMIN-20"];
  assert.equal(tat.administrationMode, "examiner-only");
  assert.equal(typeof tat.score, "function");
});

test("MACE-52 distinguishes exposure ages, no-exposure responses, and declined responses", () => {
  const result = client.scoring.scoreInstrument("MACE-52-WORKING-ID", syntheticAnswers()["MACE-52-WORKING-ID"]);
  assert.equal(result.ok, true);
  assert.equal(result.score.answeredCount, 50);
  assert.equal(result.score.declinedCount, 2);
  assert.equal(result.score.noExposureCount, 10);
  assert.equal(result.score.exposedItemCount, 40);
  assert.match(result.score.display, /usia ditandai pada 40 butir/);
  assert.equal(result.score.numericScoreAvailable, false);
});

test("server submission validation accepts valid MACE sentinel values and optional TAT placeholder", () => {
  const result = server.validate("sesi25", { sessionKey: "sesi25", answers: syntheticAnswers() }, true);
  assert.equal(result.ok, true, result.message);
});

test("server submission validation accepts omitted TAT because it is a separate examiner record", () => {
  const answers = syntheticAnswers();
  delete answers["TAT-ADMIN-20"];
  const result = server.validate("sesi25", { sessionKey: "sesi25", answers }, true);
  assert.equal(result.ok, true, result.message);
});

test("server rejects invalid mixed MACE sentinel and age values", () => {
  const answers = syntheticAnswers();
  answers["MACE-52-WORKING-ID"][0] = [0, 4];
  const result = server.validate("sesi25", { sessionKey: "sesi25", answers }, true);
  assert.equal(result.ok, false);
  assert.match(result.message, /Kronologi usia/);
});

test("server deterministic results include MACE descriptive response status without inventing Rasch scores", () => {
  const scores = server.calculate("sesi25", syntheticAnswers());
  const mace = scores["MACE-52-WORKING-ID"];
  assert.ok(mace, "MACE result must be included in the server report");
  assert.equal(mace.numericScoreAvailable, false);
  assert.equal(mace.answeredCount, 50);
  assert.equal(mace.declinedCount, 2);
  assert.equal(mace.noExposureCount, 10);
  assert.equal(mace.exposedItemCount, 40);
  assert.match(mace.display, /tidak ingin menjawab: 2 butir/);
});

test("server results keep examiner-only TAT out of client questionnaire scoring", () => {
  const scores = server.calculate("sesi25", syntheticAnswers());
  assert.equal(Object.prototype.hasOwnProperty.call(scores, "TAT-ADMIN-20"), false);
});

test("all-blank SSCT remains a valid voluntary-skip record, not an invalid numeric score", () => {
  const answers = syntheticAnswers();
  answers["SSCT-SACKS-60-ID"] = Array(60).fill("");
  const clientResult = client.scoring.scoreInstrument("SSCT-SACKS-60-ID", answers["SSCT-SACKS-60-ID"]);
  const serverValidation = server.validate("sesi25", { sessionKey: "sesi25", answers }, true);
  const serverResult = server.calculate("sesi25", answers)["SSCT-SACKS-60-ID"];
  assert.equal(clientResult.ok, true);
  assert.equal(clientResult.score.answeredCount, 0);
  assert.equal(clientResult.score.skippedCount, 60);
  assert.equal(serverValidation.ok, true, serverValidation.message);
  assert.equal(serverResult.answeredCount, 0);
  assert.equal(serverResult.skippedCount, 60);
});

function createHandler(handlerName) {
  const worker = read("worker.js");
  const source = extractFunction(worker, handlerName);
  const authenticateCounselor = async request =>
    request.headers.get("Authorization") === "Bearer synthetic-examiner"
      ? { user: "synthetic-examiner" }
      : null;
  const readJson = async request => {
    try {
      const body = await request.json();
      return { body };
    } catch {
      return { error: "invalid_json" };
    }
  };
  const jsonResponse = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  const validClientId = value => /^[A-Za-z0-9_-]{1,100}$/.test(value);
  const appendClinicalAudit = async () => {};
  return new Function(
    "authenticateCounselor", "readJson", "jsonResponse", "validClientId", "appendClinicalAudit",
    source + "\\nreturn " + handlerName + ";"
  )(authenticateCounselor, readJson, jsonResponse, validClientId, appendClinicalAudit);
}

function syntheticEnv() {
  const data = new Map();
  return {
    ASESMEN_KV: {
      get: async key => data.has(key) ? data.get(key) : null,
      put: async (key, value) => { data.set(key, value); }
    }
  };
}

test("TAT examiner endpoint stores a separate record and enforces revision conflicts", async () => {
  const handler = createHandler("handleSession25TatRecord");
  const env = syntheticEnv();
  const url = new URL("https://synthetic.invalid/api/session25/tat?clientId=CLI-SYNTHETIC-25");
  const slots = Array.from({ length: 20 }, (_, index) => ({
    status: index === 0 ? "completed" : "not-administered",
    cardCode: index === 0 ? "SYNTHETIC-CARD" : "",
    narrative: index === 0 ? "Cerita sintetis untuk uji penyimpanan." : ""
  }));
  const post = () => new Request(url, {
    method: "POST",
    headers: { Authorization: "Bearer synthetic-examiner", "Content-Type": "application/json" },
    body: JSON.stringify({ examinerName: "Pemeriksa Sintetis", slots, expectedRevision: 0 })
  });
  const saved = await handler(post(), url, env);
  assert.equal(saved.status, 200);
  const savedBody = await saved.json();
  assert.equal(savedBody.record.instrumentId, "TAT-ADMIN-20");
  assert.equal(savedBody.record.revision, 1);
  assert.equal(await env.ASESMEN_KV.get("client:CLI-SYNTHETIC-25"), null);

  const get = await handler(new Request(url, { headers: { Authorization: "Bearer synthetic-examiner" } }), url, env);
  assert.equal(get.status, 200);
  assert.equal((await get.json()).record.revision, 1);

  const stale = await handler(post(), url, env);
  assert.equal(stale.status, 409);
});

test("SSCT examiner endpoint stores 60 manual ratings separately and enforces revision conflicts", async () => {
  const handler = createHandler("handleSession25SsctReview");
  const env = syntheticEnv();
  const url = new URL("https://synthetic.invalid/api/session25/ssct-review?clientId=CLI-SYNTHETIC-25");
  const ratings = Array.from({ length: 60 }, (_, index) => ({ itemNo: index + 1, rating: index < 4 ? "1" : "" }));
  const payload = { examinerName: "Pemeriksa Sintetis", ratings, areaNotes: Array(15).fill("Catatan sintetis."), expectedRevision: 0 };
  const post = () => new Request(url, {
    method: "POST",
    headers: { Authorization: "Bearer synthetic-examiner", "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const saved = await handler(post(), url, env);
  assert.equal(saved.status, 200);
  const savedBody = await saved.json();
  assert.equal(savedBody.record.instrumentId, "SSCT-SACKS-60-ID");
  assert.equal(savedBody.record.ratings.length, 60);
  assert.equal(savedBody.record.areaNotes.length, 15);
  assert.equal(savedBody.record.scoring.automatic, false);
  assert.equal(await env.ASESMEN_KV.get("client:CLI-SYNTHETIC-25"), null);

  const stale = await handler(post(), url, env);
  assert.equal(stale.status, 409);
});

test("TAT and SSCT examiner endpoints reject unauthenticated requests", async () => {
  const env = syntheticEnv();
  const tatUrl = new URL("https://synthetic.invalid/api/session25/tat?clientId=CLI-SYNTHETIC-25");
  const ssctUrl = new URL("https://synthetic.invalid/api/session25/ssct-review?clientId=CLI-SYNTHETIC-25");
  const tat = await createHandler("handleSession25TatRecord")(new Request(tatUrl), tatUrl, env);
  const ssct = await createHandler("handleSession25SsctReview")(new Request(ssctUrl), ssctUrl, env);
  assert.equal(tat.status, 401);
  assert.equal(ssct.status, 401);
});
