const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("worker.js", "utf8");
const start = source.indexOf("function mergeClinicalReportSectionsWithDeterministicSource(");
assert.notEqual(start, -1);
const end = source.indexOf("\n}\n", start);
assert.notEqual(end, -1);
const sandbox = {};
vm.runInNewContext(source.slice(start, end + 2), sandbox);

test("latest deterministic scoring overrides stale report edits while narrative edits remain", () => {
  const merged = sandbox.mergeClinicalReportSectionsWithDeterministicSource(
    { scoringResult: "Skor baru dari jawaban server", caseConceptualization: "Formulasi otomatis" },
    { scoringResult: "Skor lama dari laporan", caseConceptualization: "Formulasi konselor" }
  );
  assert.equal(merged.scoringResult, "Skor baru dari jawaban server");
  assert.equal(merged.caseConceptualization, "Formulasi konselor");
});
