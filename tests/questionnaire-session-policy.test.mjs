import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const workerSource = fs.readFileSync("worker.js", "utf8");
const policyStart = workerSource.indexOf("const QUESTIONNAIRE_SESSION_KEYS");
const policyEnd = workerSource.indexOf("function sessionEntryAllowed", policyStart);
assert.ok(policyStart >= 0 && policyEnd > policyStart);
const runtime = new Function(workerSource.slice(policyStart, policyEnd) +
  "return { keys:QUESTIONNAIRE_SESSION_KEYS, instruments:QUESTIONNAIRE_SESSION_INSTRUMENTS, policy:QUESTIONNAIRE_SERVER_POLICY, get:getServerQuestionnairePolicy };")();
const appSource = fs.readFileSync("app.js", "utf8");
const clientStart = appSource.indexOf("const QUESTIONNAIRE_SESSION_POLICY");
const clientEnd = appSource.indexOf("function getQuestionnaireSessionPolicy", clientStart);
const clientPolicy = new Function(appSource.slice(clientStart, clientEnd) + "return QUESTIONNAIRE_SESSION_POLICY;")();

test("server and client open exactly sessions 1-24 as exploratory and non-diagnostic", () => {
  assert.equal(runtime.keys.length, 25);
  for (let i=1;i<=24;i++) {
    const key="sesi"+i, policy=runtime.policy[key];
    assert.equal(policy.enabled,true,key);
    assert.equal(policy.mode,"exploratory",key);
    assert.equal(policy.nonDiagnostic,true,key);
    assert.deepEqual(Array.from(policy.allowedInstruments),Array.from(runtime.instruments[key]));
    assert.equal(runtime.get(key,runtime.instruments[key]).allowed,true,key);
    assert.equal(clientPolicy[key].enabled,true,key);
    assert.equal(clientPolicy[key].mode,"exploratory",key);
  }
});
test("session 25 is excluded from all client intake gates",()=>{
  assert.equal(runtime.policy.sesi25.enabled,false);
  assert.equal(runtime.policy.sesi25.mode,"excluded");
  assert.deepEqual(Array.from(runtime.policy.sesi25.allowedInstruments),[]);
  assert.equal(runtime.get("sesi25",runtime.instruments.sesi25).allowed,false);
  assert.equal(clientPolicy.sesi25.enabled,false);
  assert.equal(clientPolicy.sesi25.mode,"excluded");
});
test("server allowlist remains fail-closed for missing, empty, or unapproved instruments",()=>{
  const allowed=runtime.policy.sesi4.allowedInstruments;
  assert.equal(runtime.get("sesi4",[allowed[0]],{sesi4:{enabled:true,allowedInstruments:[allowed[0]]}}).allowed,true);
  assert.equal(runtime.get("sesi4",[...allowed,"UNAPPROVED"],{sesi4:{enabled:true,allowedInstruments:Array.from(allowed)}}).allowed,false);
  assert.equal(runtime.get("sesi4",[],{sesi4:{enabled:true,allowedInstruments:Array.from(allowed)}}).allowed,false);
});
test("client draft writes re-check policy before acquiring a draft lock, including old session-25 links",()=>{
  const start=workerSource.indexOf("async function handleSaveClientProgress");
  const end=workerSource.indexOf("async function handleGetClientPsychologicalSummary",start);
  const save=workerSource.slice(start,end);
  assert.ok(save.includes("!sessionEntryAllowed(questionnaireLink.sessionKey)"));
  assert.ok(save.includes("QUESTIONNAIRE_SESSION_EXCLUDED"));
  assert.ok(save.indexOf("!sessionEntryAllowed(questionnaireLink.sessionKey)")<save.indexOf("client_session_draft_begin"));
});
