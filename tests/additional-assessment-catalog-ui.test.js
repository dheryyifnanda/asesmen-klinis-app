const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const catalogSource = fs.readFileSync("additional-assessment-catalog.js", "utf8");
const dashboardSource = fs.readFileSync("clinical-assessment-dashboard.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");

function loadCatalog() {
  const window = {};
  vm.runInNewContext(catalogSource, { window });
  return window.ADDITIONAL_SESSION_CATALOG;
}

test("all six remaining additional assessment plans are retained with fail-closed metadata", () => {
  const catalog = loadCatalog();
  assert.equal(catalog.length, 9);
  assert.deepEqual(Array.from(catalog, item => item.key), [
    "sesi5","sesi6","sesi7","sesi8","sesi9","sesi10","sesi11","sesi12","sesi11_legacy"
  ]);
  assert.ok(catalog.every(item => item.enabled === false));
  assert.equal(catalog.find(item => item.key === "sesi5").totalItems, 72);
  assert.equal(catalog.find(item => item.key === "sesi6").totalItems, 78);
  assert.equal(catalog.find(item => item.key === "sesi7").totalItems, 122);
  assert.deepEqual(
    Array.from(catalog.find(item => item.key === "sesi8").alternatives, item => item.items),
    [25,99]
  );
  assert.equal(catalog.find(item => item.key === "sesi9").totalItems, 10);
});

test("all planned instrument combinations and their item counts remain exact", () => {
  const catalog = loadCatalog();
  const pairs = key => Array.from(catalog.find(item => item.key === key).instruments, item => [item.id,item.items]);
  assert.deepEqual(pairs("sesi5"), [
    ["PHQ-9",9],["MDQ",15],["I-PANAS-SF",10],["PANAS",20],["DERS-18",18]
  ]);
  assert.deepEqual(pairs("sesi6"), [
    ["BDI-II",21],["MDQ",15],["BRUMS",24],["DERS-18",18]
  ]);
  assert.deepEqual(pairs("sesi7"), [
    ["BDI-II",21],["HCL-32",32],["POMS-SF",30],["TEMPS-A Singkat",39]
  ]);
  assert.deepEqual(pairs("sesi9"), [["MSI-BPD",10]]);
  assert.ok(catalog.every(item => Array.isArray(item.reviewFlags) && item.reviewFlags.length > 0));
});

test("instrument-specific rights and safety blockers are explicit", () => {
  const catalog = loadCatalog();
  const flags = key => catalog.find(item => item.key === key).reviewFlags.join(" ");
  assert.match(flags("sesi5"), /1\.310/);
  assert.match(flags("sesi5"), /MDQ.*izin/);
  assert.match(flags("sesi5"), /item 9.*keselamatan/);
  assert.match(flags("sesi5"), /13 butir gejala.*dua tindak lanjut/);
  assert.match(flags("sesi5"), /DERS-SF Indonesia.*738/);
  assert.match(flags("sesi5"), /item 5 dan 9/);
  assert.match(flags("sesi6"), /13 gejala.*algoritma tiga komponen/);
  assert.match(flags("sesi6"), /populasi klinis belum terkonfirmasi/);
  assert.match(flags("sesi6"), /Pearson/);
  assert.match(flags("sesi8"), /PID-5-BF Adult.*25/);
  assert.match(flags("sesi5"), /izin hanya kepada peneliti akademik.*nonkomersial/);
  assert.match(flags("sesi5"), /persetujuan penulis dan APA/);
  assert.match(flags("sesi9"), /10 item ya\/tidak/);
  assert.match(flags("sesi11_legacy"), /OCD Scales, Inc.*perjanjian lisensi/);
  assert.match(flags("sesi11_legacy"), /pembacaan ketat/);
  assert.match(flags("sesi11_legacy"), /Qualification Level B/);
  assert.match(flags("sesi11_legacy"), /Lab pengembang menyatakan PQ versi mereka dapat digunakan untuk riset\/klinis\/EHR/);
  assert.match(flags("sesi11_legacy"), /izin terjemahan dan back-translation/);
  assert.match(flags("sesi11_legacy"), /CAPE-42.*dua penilaian per prompt/);
  assert.match(flags("sesi7"), /POMS-SF 30 butir.*Shacham \(1983\)/);
  assert.match(flags("sesi7"), /POMS-2 short form.*35 item/);
  assert.match(flags("sesi7"), /Shacham \(1983\)/);
  assert.match(flags("sesi7"), /BRUMS adalah 24 descriptor.*enam subskala/);
  assert.match(flags("sesi7"), /studi Jepang.*poor model fit.*18 item/);
  assert.match(flags("sesi11_legacy"), /SRP-SF 29 butir.*empat facet/);
  assert.match(flags("sesi11_legacy"), /NPI-16.*hak cipta/);
  assert.match(flags("sesi11_legacy"), /penerjemahan tanpa izin tertulis/);
});

test("Sesi 11 records the unresolved duplicate pair and mathematically correct range", () => {
  const plan = loadCatalog().find(item => item.key === "sesi11_legacy");
  assert.equal(plan.alternatives.length, 6);
  const minimum = plan.alternatives.reduce((sum, pair) => sum + Math.min(...pair.map(item => item.items)), 0);
  const maximum = plan.alternatives.reduce((sum, pair) => sum + Math.max(...pair.map(item => item.items)), 0);
  assert.equal(minimum, 119);
  assert.equal(maximum, 321);
  assert.match(plan.reviewFlags.join(" "), /bukan 327/);
  assert.match(plan.reviewFlags.join(" "), /tercantum dua kali/);
});

test("active Alat Test Psikologi mounts the additional catalog using safe text nodes", () => {
  const mount = dashboardSource.indexOf("function mountAdditionalAssessmentCatalog(root)");
  const next = dashboardSource.indexOf("\n  function appendText(parent,tag,className,textValue)", mount);
  assert.ok(mount >= 0 && next > mount, "catalog mount helper must exist");
  const helper = dashboardSource.slice(mount, next);
  assert.match(helper, /window\.ADDITIONAL_SESSION_CATALOG/);
  assert.match(helper, /root\.appendChild\(catalog\)/);
  assert.match(helper, /catalogTitle\.id = "additional-assessment-catalog-title"/);
  assert.match(dashboardSource, /node\.textContent = textValue == null/);
  assert.match(helper, /dataset\.launchable/);
  assert.doesNotMatch(helper, /\.innerHTML\s*=/);
  assert.doesNotMatch(helper, /addEventListener\s*\(/);
  assert.match(dashboardSource, /if \(questionnaire\) mountAdditionalAssessmentCatalog\(questionnaire\)/);
  assert.ok(
    html.indexOf("additional-assessment-catalog.js") < html.indexOf("clinical-assessment-dashboard.js"),
    "catalog data must load before the active assessment dashboard"
  );
});

test("catalog entries remain descriptive only and never publish additional assessment links", () => {
  const helper = dashboardSource.slice(
    dashboardSource.indexOf("function mountAdditionalAssessmentCatalog(root)"),
    dashboardSource.indexOf("\n  function appendText(parent,tag,className,textValue)", dashboardSource.indexOf("function mountAdditionalAssessmentCatalog(root)"))
  );
  assert.doesNotMatch(helper, /fetch\s*\(/);
  assert.doesNotMatch(helper, /issueLink\s*\(/);
  assert.doesNotMatch(helper, /createElement\(["']button["']\)/);
  assert.match(helper, /Nonaktif — verifikasi belum selesai/);
});

test("repository validation keeps syntax and regression coverage for the catalog", () => {
  assert.match(workflow, /node --check additional-assessment-catalog\.js/);
  assert.match(workflow, /tests\/\*\.test\.js tests\/\*\.test\.mjs/);
});

test("new Sesi 10–12 remain catalog-only, disabled, and preserve requested instrument metadata", () => {
  const catalog = loadCatalog();
  const session10 = catalog.find(item => item.key === "sesi10");
  const session11 = catalog.find(item => item.key === "sesi11");
  const session12 = catalog.find(item => item.key === "sesi12");
  assert.ok(session10 && session11 && session12);
  assert.deepEqual([session10.label, session11.label, session12.label], ["Sesi 10","Sesi 11","Sesi 12"]);
  assert.ok([session10,session11,session12].every(item => item.enabled === false && item.status === "pending_validation_and_license"));
  assert.equal(session10.instruments.length, 12);
  assert.equal(session10.instruments.find(item => item.id === "WHODAS 2.0").alternatives.length, 2);
  assert.equal(session10.instruments.find(item => item.id === "FAD").alternatives.length, 2);
  assert.equal(session11.instruments.length, 14);
  assert.equal(session12.instruments.length, 16);
  assert.match(session10.reviewFlags.join(" "), /WHOQOL-BREF/);
  assert.match(session10.reviewFlags.join(" "), /HEADSSS/);
  assert.doesNotMatch(JSON.stringify([session10,session11]), /ECR|Experiences in Close Relationships/i);
  assert.match(session11.reviewFlags.join(" "), /IAT/);
  assert.match(session11.reviewFlags.join(" "), /FIRO-B/);
  assert.match(session12.reviewFlags.join(" "), /C-SSRS/);
  assert.match(session12.reviewFlags.join(" "), /CTS2/);
});
