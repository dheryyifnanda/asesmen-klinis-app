import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assertAiAllowedForArea, isAiBlockedArea } from "../ai-area-lock.js";
import { sanitizeClinicalPayloadForAI, prepareGovernedAIRequest, CLINICAL_AI_DRAFT_STATUS } from "../ai-privacy-guard.js";
import { runTriProviderAi } from "../multi-provider-tri-ai.js";

test("AI blocked on Summary Workspace and Client Records routes", () => {
  for (const context of [
    { area: "SUMMARY_WORKSPACE" },
    { route: "/lembar-kerja-ringkasan" },
    { module: "client-records.js" },
    { route: "/api/adult-clinical-record", module: "rekam-klinis-dewasa" }
  ]) {
    assert.equal(isAiBlockedArea(context), true);
    assert.throws(() => assertAiAllowedForArea(context), error => error.code === "AI_AREA_BLOCKED" && error.status === 403);
  }
  assert.equal(assertAiAllowedForArea({ area: "DRAWING_SESSION", route: "/sesi-menggambar" }), true);
});

test("Rekam Klien has no AI generation or AI-derived review unlock", () => {
  const ui = readFileSync("rekam-klinis-dewasa.js", "utf8");
  const worker = readFileSync("worker.js", "utf8");
  assert.doesNotMatch(ui, /aiDraftStatus|generateAutomaticDraft|\/api\/ai-clinical-assistant/);
  assert.match(ui, /reviewStatus === "reviewed"/);
  assert.doesNotMatch(worker, /generate_session_record_ai_draft/);
  assert.match(worker, /if \(body\.action === "generate-session-record"\) \{\s*return jsonResponse\(\{ok:false,code:"AI_AREA_BLOCKED"/);
  assert.match(worker, /reviewStatus: "reviewed"/);
  assert.doesNotMatch(worker, /aiDraftStatus: "reviewed"/);
});

test("sanitizes client name, NIK, phone, email and identity URLs", () => {
  const clean = sanitizeClinicalPayloadForAI({
    clientName: "Budi Santoso",
    nik: "1234567890123456",
    phone: "081234567890",
    email: "budi@example.test",
    address: "Jl. Contoh No. 1",
    birthDate: "1990-01-02",
    age: 36,
    clinicalNotes: "Budi Santoso memiliki NIK 1234567890123456 dan kontak 081234567890 serta budi@example.test",
    photoUrl: "https://example.test/ktp.jpg",
    instrumentScores: { phq9: 7 }
  });
  const serialized = JSON.stringify(clean);
  for (const forbidden of ["Budi Santoso", "1234567890123456", "081234567890", "budi@example.test", "Jl. Contoh", "1990-01-02", "ktp.jpg"]) {
    assert.equal(serialized.includes(forbidden), false, forbidden + " must not leave sanitized payload");
  }
  assert.equal(clean.instrumentScores.phq9, 7);
  assert.equal(clean.ageBracket, "35-39 tahun");
  assert.equal(clean._privacyMeta.sanitizationApplied, true);
});

test("sanitizer removes snake_case, nested name aliases, identity URLs and ISO DOB from free text", () => {
  const clean = sanitizeClinicalPayloadForAI({
    client_name: "Siti Rahma",
    participant_name: "Siti Rahma",
    profile: { full_name: "Siti Rahma", birth_date: "1994-02-03", photo_url: "https://example.test/ktp.png" },
    clinical_notes: "Siti Rahma lahir 1994-02-03, NIK 1234567890123456, kontak 081234567890, email siti@example.test, alamat Jl. Melati No. 2"
  });
  const serialized = JSON.stringify(clean);
  for (const forbidden of ["Siti Rahma", "1994-02-03", "1234567890123456", "081234567890", "siti@example.test", "ktp.png", "Jl. Melati"]) {
    assert.equal(serialized.includes(forbidden), false, forbidden + " must not leave sanitized payload");
  }
  assert.equal(clean.profile.full_name, "[KLIEN]");
  assert.equal(clean.profile.birth_date, "[TANGGAL_LAHIR_DISAMARKAN]");
  assert.equal(clean.profile.photo_url, "[URL_IDENTITAS_DIHAPUS]");
});

test("consent and clinician identity are mandatory; output receives draft governance tag", () => {
  assert.throws(() => prepareGovernedAIRequest({
    areaContext: { area: "DRAWING_SESSION" }, consentRecord: {}, rawClinicalData: {},
    featureType: "ASSESSMENT", clinicianId: "clinician-1"
  }), error => error.code === "PRIVACY_BLOCK");
  const prepared = prepareGovernedAIRequest({
    areaContext: { area: "QUESTIONNAIRE" },
    consentRecord: { aiProcessingConsent: true, aiConsentNotes: "purpose explained", consentedAt: "2026-12-16T00:00:00Z" },
    rawClinicalData: { clientName: "Budi Santoso", clinicalNotes: "Budi Santoso" },
    featureType: "ASSESSMENT", clinicianId: "clinician-1"
  });
  assert.equal(prepared.governanceTag.status, CLINICAL_AI_DRAFT_STATUS);
  assert.equal(JSON.stringify(prepared.payload).includes("Budi Santoso"), false);
});

test("fallback continues to Groq and Cloudflare after Gemini HTTP 403", async () => {
  const calls = [];
  const result = await runTriProviderAi({
    prompt: "buat draf anonim", preferredOrder: ["gemini", "groq", "cloudflare"],
    providers: {
      gemini: async () => { calls.push("gemini"); const e = new Error("forbidden"); e.httpStatus = 403; throw e; },
      groq: async () => { calls.push("groq"); return "hasil Groq"; },
      cloudflare: async () => { calls.push("cloudflare"); return "hasil Cloudflare"; }
    }
  });
  assert.deepEqual(calls, ["gemini", "groq"]);
  assert.equal(result.provider, "groq");
  assert.equal(result.fallbackUsed, true);
  assert.equal(result.output, "hasil Groq");
});

test("drawing-style parallel adapters settle and preserve partial successes", async () => {
  const result = await runTriProviderAi({
    prompt: "deskripsikan gambar anonim", strategy: "parallel",
    providers: {
      gemini: async () => { throw new Error("blocked"); },
      groq: async () => "deskripsi visual",
      cloudflare: async () => "hasil alternatif"
    }
  });
  assert.equal(result.ok, true);
  assert.equal(result.output, "deskripsi visual");
  assert.deepEqual(result.successfulProviders.sort(), ["cloudflare", "groq"]);
});
