import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const worker=fs.readFileSync("worker.js","utf8");
const workflow=fs.readFileSync(".github/workflows/main.yml","utf8");
const fetchStart=worker.indexOf("async fetch(request, env, ctx)");
const hivRoute=worker.indexOf("if (hivIntakeRoute)",fetchStart);
const linkGate=worker.indexOf('if (url.pathname === "/api/questionnaire-link" && ["GET","POST"].includes(request.method))',fetchStart);
const linkRoute=worker.indexOf('if (url.pathname === "/api/questionnaire-link" && request.method === "POST")',linkGate+20);
test("general questionnaire entry gate allows only owner-approved sessions 1-24",()=>{
 assert.ok(fetchStart>=0&&linkGate>hivRoute&&linkRoute>linkGate);
 assert.ok(worker.slice(linkGate,linkRoute).includes("questionnaireLinkRequestAllowed"));
 assert.ok(worker.includes('key !== "sesi25"'));
 assert.ok(worker.includes("QUESTIONNAIRE_SESSION_EXCLUDED"));
});
test("standalone personality submission remains independently fail-closed",()=>{
 const gate=worker.indexOf('if (url.pathname === "/api/personality-submission" && request.method === "POST")',fetchStart);
 assert.ok(gate>linkGate&&gate<linkRoute);
 assert.ok(worker.slice(gate,gate+500).includes("QUESTIONNAIRE_ENTRY_PAUSED"));
});
test("production smoke distinguishes an authenticated session route from excluded session 25",()=>{
 assert.match(workflow,/questionnaire_issue_status/);
 assert.match(workflow,/test "\$questionnaire_issue_status" = "401"/);
 assert.match(workflow,/questionnaire_excluded_status/);
 assert.match(workflow,/test "\$questionnaire_excluded_status" = "410"/);
});
test("separate K1/K2 intake remains routed before the general questionnaire gate",()=>{
 assert.ok(hivRoute>=0&&hivRoute<linkGate);
 assert.ok(worker.slice(hivRoute,linkGate).includes("hivPsychosocialApi.createLink"));
});
