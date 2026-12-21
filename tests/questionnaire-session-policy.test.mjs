import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../worker.js";

const source = fs.readFileSync("worker.js","utf8");
const start = source.indexOf("function getServerQuestionnairePolicy");
const getServerQuestionnairePolicy = new Function("QUESTIONNAIRE_SERVER_POLICY",
  source.slice(start, source.indexOf("function sessionEntryAllowed")) + "return getServerQuestionnairePolicy;")({});

const policies = { sesi4: { enabled:true, allowedInstruments:["A"] } };

test("sesi terbuka hanya bila semua instrumennya diizinkan", () => {
  assert.equal(getServerQuestionnairePolicy("sesi4", ["A"], policies).allowed, true);
  assert.equal(getServerQuestionnairePolicy("sesi4", ["A","B"], policies).allowed, false);
  assert.equal(getServerQuestionnairePolicy("sesi4", [], policies).allowed, false);
  assert.equal(getServerQuestionnairePolicy("sesi5", ["A"], policies).allowed, false);
});

test("semua sesi masih tertutup untuk penerbitan dan penyimpanan klien", async () => {
  const env = { ASESMEN_KV: { get: async () => null } };
  for (let i = 1; i <= 25; i++) {
    const post = (path, body) => worker.fetch(new Request("https://x.test" + path, { method:"POST",
      headers:{ "Content-Type":"application/json" }, body:JSON.stringify(body) }), env, {});
    assert.equal((await post("/api/questionnaire-link", { type:"sesi" + i, clientId:"c1", enabled:true })).status, 410);
    assert.equal((await post("/api/client-session", { clientId:"c1", sessionKey:"sesi" + i,
      submission:{ answers:{} } })).status, 410);
  }
});
