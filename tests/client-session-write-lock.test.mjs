import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync("worker.js", "utf8");
const begin = worker.indexOf('if (body.type === "client_session_draft_begin")');
const end = worker.indexOf('if (body.type === "client_session_draft_end")', begin);
assert.ok(begin >= 0 && end > begin, "draft writer lock operation must exist");
const draftBegin = worker.slice(begin, end);

test("questionnaire snapshot writes admit only one active writer", () => {
  assert.match(draftBegin, /if \(\(Number\(state\.activeWriters\) \|\| 0\) > 0\) return \{ ok:false, reason:"writer_in_progress"/);
  assert.match(draftBegin, /state\.activeWriters = 1;/);
  assert.doesNotMatch(draftBegin, /Math\.min\(100, Math\.max\(0, Number\(state\.activeWriters\) \|\| 0\) \+ 1\)/);
});

test("concurrent draft conflict preserves local answers and asks client to retry", () => {
  const saveHandler = worker.slice(worker.indexOf("const usesClientSessionWriteLock"), worker.indexOf("const CLINICAL_DOCUMENTATION_FIELDS"));
  assert.match(saveHandler, /!lock \|\| !lock\.ok/);
  assert.match(saveHandler, /Jawaban lokal tetap aman; tunggu sebentar lalu kirim ulang/);
});
