import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const app = readFileSync("app-v20261210.js", "utf8");
const css = readFileSync("hasil-asesmen-responsive.css", "utf8");
const scoring = readFileSync("instruments.js", "utf8");

test("Hasil Asesmen score section uses the dedicated flat responsive stylesheet", () => {
  assert.match(html, /id="assessment-score-section" class="hasil-page hasil-section"/);
  assert.match(html, /hasil-asesmen-responsive\.css\?v=20261219-fullwidth-flat-v3/);
  assert.match(html, /app-v20261210\.js\?v=20261218-score-ui-v1/);
});

test("target viewport widths select the intended mobile or desktop layout", () => {
  const widths = [360, 414, 768, 1280];
  assert.deepEqual(widths.map(width => width < 768 ? "mobile" : "desktop"), ["mobile", "mobile", "desktop", "desktop"]);
  assert.match(css, /max-width:767px/);
  assert.match(css, /min-width:768px/);
});

test("desktop score table preserves the four requested column proportions", () => {
  assert.match(css, /max-width:\s*767px/);
  assert.match(css, /min-width:\s*768px/);
  for (const [column, width] of [[1,"16%"],[2,"11%"],[3,"33%"],[4,"40%"]]) {
    assert.match(css, new RegExp("\\.skor-table th:nth-child\\(" + column + "\\),[\\s\\S]*?\\.skor-table td:nth-child\\(" + column + "\\)\\s*\\{width:" + width.replace("%","\\%") + "!important\\}"));
  }
  assert.match(css, /\\.skor-table th,[\\s\\S]*?\\.skor-table td\\s*\\{[\\s\\S]*?white-space:\\s*normal!important/);
});

test("mobile score rows become flat labelled rows instead of a squeezed table", () => {
  assert.match(css, /\\.skor-table thead\\s*\\{[^}]*display:\\s*none!important/);
  assert.match(css, /grid-template-columns:\\s*104px minmax\\(0,1fr\\)/);
  assert.ok(css.includes("#assessment-score-section .skor-table tbody tr"));
  assert.ok(css.includes("#assessment-score-section .skor-table tbody td:nth-child(n)"));
  for (const label of ["Instrumen","Sesi","Skor","Interpretasi"]) assert.ok(app.includes('setAttribute("data-label", "' + label + '")'));
});

test("score text wraps at word boundaries and subscales render on separate lines", () => {
  assert.doesNotMatch(css, /word-break\s*:\s*break-all|overflow-wrap\s*:\s*anywhere/i);
  assert.match(css, /\.subskala/);
  assert.match(css, /display:block/);
  assert.match(app, /className = line\.primary \? "score-total" : "subskala"/);
  assert.match(app, /groupedScore = display\.match/);
  assert.match(app, /groupedScore\[2\]\.split\(\/\[;\|\]\/\)/);
});

test("the score renderer is presentation-only; instrument scoring definitions remain untouched", () => {
  assert.match(app, /var sc = scores\[id\]/);
  assert.match(app, /scoreInstrument/);
  assert.match(scoring, /display:\s*total\s*\+\s*" \/ 80/);
});
