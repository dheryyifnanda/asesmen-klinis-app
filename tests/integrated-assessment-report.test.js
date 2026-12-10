const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const report=fs.readFileSync("integrated-assessment-report.js","utf8");
const records=fs.readFileSync("client-records.js","utf8");
const index=fs.readFileSync("index.html","utf8");
test("integrated A4 report exporter parses and is loaded by the counselor app",()=>{
  assert.doesNotThrow(()=>new Function(report));
  assert.match(index,/integrated-assessment-report\.js\?v=20261210-integrated-a4-v1/);
  assert.match(records,/clinical:client-selected/);
  assert.match(records,/record:selected/);
});
test("integrated report uses the selected Client ID record and supported archive endpoints",()=>{
  assert.match(report,/api\("\/api\/journal\/30days\?clientId=/);
  assert.match(report,/api\("\/api\/clinical-assessment\/results\?clientId=/);
  assert.doesNotMatch(report,/api\("\/api\/clients\//);
  assert.match(report,/record=clientRecord/);
});
test("integrated report provides A4 print, instrument scores, recommendations and SOAP",()=>{
  assert.match(report,/@page\{size:A4 portrait/);
  assert.match(report,/Ringkasan Skor & Hasil Instrumen/);
  assert.match(report,/Rekomendasi Arah Intervensi Klinis/);
  assert.match(report,/HASIL SESUAI SOAP/);
  assert.match(report,/window\.print\(\)/);
});
test("HIV and psychosocial archives remain optional and require recorded consent",()=>{
  assert.match(report,/Apakah Anda ingin menyertakan arsip asesmen HIV/);
  assert.match(report,/status==="completed"&&x\.scoringResult&&x\.consent\?\.accepted===true/);
});
test("clinical screening alerts are described as follow-up prompts, not diagnoses",()=>{
  assert.match(report,/Sinyal skrining, bukan diagnosis/);
  assert.match(report,/DRAF — belum disahkan/);
});
