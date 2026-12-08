const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("clinical-governance-suite.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox);
const governance = sandbox.window.ClinicalGovernanceSuite;

test("longitudinal score trends use operational wording, not statistical significance claims", () => {
  const baseline = {
    "PHQ-9": { total: 18 },
    "GAD-7": { total: 8 },
    "WHO-5": { total: 30 },
    "DERS-16": { total: 15 }
  };
  const latest = {
    "PHQ-9": { total: 12 },
    "GAD-7": { total: 14 },
    "WHO-5": { total: 40 },
    "DERS-16": { total: 12 }
  };
  const rows = governance.compareLongitudinalScores(baseline, latest);
  const byId = Object.fromEntries(rows.map(row => [row.id, row]));
  assert.equal(byId["PHQ-9"].status, "Mengarah membaik (ambang operasional)");
  assert.equal(byId["GAD-7"].status, "Mengarah memburuk (ambang operasional)");
  assert.equal(byId["WHO-5"].status, "Mengarah membaik (ambang operasional)");
  assert.equal(byId["DERS-16"].status, "Di bawah ambang operasional");
  assert.ok(rows.every(row => !/signifikan|stabil/i.test(row.status)));
});

test("longitudinal report explains that operational thresholds are not RCI or clinical significance", () => {
  const rows = governance.compareLongitudinalScores({ "PHQ-9": { total: 15 } }, { "PHQ-9": { total: 8 } });
  const html = governance.renderLongitudinalHtml(rows);
  assert.match(html, /penanda operasional/);
  assert.match(html, /bukan bukti perubahan klinis bermakna/);
  assert.match(html, /bukan signifikansi statistik/);
  assert.match(html, /Reliable Change Index \(RCI\)/);
  assert.doesNotMatch(html, /Membaik Signifikan/);
});

test("longitudinal comparison excludes missing, blank, and non-finite score values instead of coercing them to zero", () => {
  const baseline = {
    "PHQ-9": { total: null },
    "GAD-7": { total: "" },
    "WHO-5": { total: "   " },
    "DERS-16": { total: "not-a-score" },
    "PCL-5": {},
    "WHODAS-2-12": { total: 20 }
  };
  const latest = {
    "PHQ-9": { total: 0 },
    "GAD-7": { total: 0 },
    "WHO-5": { total: 0 },
    "DERS-16": { total: 10 },
    "PCL-5": { total: 5 },
    "WHODAS-2-12": { total: 15 }
  };
  const rows = governance.compareLongitudinalScores(baseline, latest);
  assert.equal(rows.map(row => row.id).join(","), "WHODAS-2-12");
  assert.equal(rows[0].baseline, 20);
  assert.equal(rows[0].latest, 15);
});

test("longitudinal comparison preserves legitimate zero scores and numeric strings", () => {
  const rows = governance.compareLongitudinalScores(
    { "PHQ-9": { total: 0 }, "GAD-7": { total: "4" } },
    { "PHQ-9": { total: 0 }, "GAD-7": { total: "8" } }
  );
  const byId = Object.fromEntries(rows.map(row => [row.id, row]));
  assert.equal(byId["PHQ-9"].baseline, 0);
  assert.equal(byId["PHQ-9"].latest, 0);
  assert.equal(byId["GAD-7"].baseline, 4);
  assert.equal(byId["GAD-7"].latest, 8);
});

test("referral letter escapes untrusted client and note values before HTML output", () => {
  const html = governance.buildSpkjReferralLetterHtml({
    meta: { clientId: "<script>alert(1)</script>", clientName: "<img src=x onerror=alert(1)>" },
    clinicalReview: { spkjNotes: "<svg onload=alert(1)>", safetyPlan: "<b>unsafe</b>" },
    scores: { "PHQ-9": { display: "<script>bad()</script>", level: "<img src=x>" } }
  });
  assert.doesNotMatch(html, /<script>|<img|<svg|<b>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;img/);
});
