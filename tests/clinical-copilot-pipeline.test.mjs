import test from "node:test";
import assert from "node:assert/strict";
import { runClinicalCopilotPipeline } from "../multi-provider-tri-ai.js";

const prompts = {
  cloudflare: "analis awal",
  gemini: "analis pembanding",
  groq: "analis domain",
  merge: "sintesis",
  evaluation: "evaluasi"
};

test("runs all three independent analyses before Gemini synthesis and Groq evaluation", async () => {
  const calls = [];
  const providers = {
    cloudflare: async ({ prompt }) => { calls.push("cloudflare:" + prompt); return "CF"; },
    gemini: async ({ prompt }) => { calls.push(prompt.includes("JAWABAN CLOUDFLARE") ? "gemini-merge" : "gemini-parallel"); return prompt.includes("JAWABAN CLOUDFLARE") ? "Jawaban Terpadu\nCatatan Konsistensi\nDisclaimer" : "Gemini"; },
    groq: async ({ prompt }) => { calls.push(prompt.includes("DRAF JAWABAN") ? "groq-evaluation" : "groq-parallel"); return prompt.includes("DRAF JAWABAN") ? "STATUS: AMAN\nCATATAN:\n- Tidak ada\nREVISI_DISARANKAN:" : "Groq"; }
  };
  const result = await runClinicalCopilotPipeline({ query: "Jelaskan konsep psikologi secara umum", providers, systemPrompts: prompts });
  assert.equal(result.status, "AMAN");
  assert.match(result.answer, /bukan diagnosis/i);
  assert.match(result.answer, /tidak menggantikan penilaian klinis/i);
  assert.equal(result.synthesis.ok, true);
  assert.equal(result.evaluation.status, "AMAN");
  assert.deepEqual(calls.slice(0, 3).sort(), ["cloudflare:Jelaskan konsep psikologi secara umum", "gemini-parallel", "groq-parallel"].sort());
  assert.equal(calls[3], "gemini-merge");
  assert.equal(calls[4], "groq-evaluation");
});

test("returns partial answer and marks unverified when one parallel provider fails", async () => {
  const providers = {
    cloudflare: async () => { throw new Error("Cloudflare unavailable"); },
    gemini: async ({ prompt }) => prompt.includes("JAWABAN GEMINI") ? "Jawaban Terpadu\nCatatan Konsistensi\nDisclaimer" : "Analisis Gemini",
    groq: async ({ prompt }) => prompt.includes("DRAF JAWABAN") ? "STATUS: AMAN\nCATATAN:\n- Baik\nREVISI_DISARANKAN:" : "Analisis Groq"
  };
  const result = await runClinicalCopilotPipeline({ query: "Pertanyaan edukatif", providers });
  assert.equal(result.ok, true);
  assert.equal(result.status, "BELUM_TERVERIFIKASI");
  assert.match(result.answer, /JAWABAN PARSIAL — BELUM TERVERIFIKASI/);
  assert.match(result.answer, /bukan diagnosis/i);
  assert.equal(result.parallel.find(x => x.provider === "cloudflare").ok, false);
  assert.equal(result.evaluation.status, "AMAN");
});

test("returns a partial provider response and unverified status when Gemini synthesis fails", async () => {
  const providers = {
    cloudflare: async () => "Analisis Cloudflare",
    gemini: async ({ prompt }) => { if (prompt.includes("JAWABAN CLOUDFLARE")) throw new Error("Gemini synthesis failed"); return "Analisis Gemini"; },
    groq: async ({ prompt }) => prompt.includes("DRAF JAWABAN") ? "STATUS: AMAN\nCATATAN:\n- Baik\nREVISI_DISARANKAN:" : "Analisis Groq"
  };
  const result = await runClinicalCopilotPipeline({ query: "Pertanyaan", providers });
  assert.equal(result.status, "BELUM_TERVERIFIKASI");
  assert.match(result.answer, /JAWABAN PARSIAL — BELUM TERVERIFIKASI/);
  assert.match(result.answer, /Analisis Cloudflare/);
  assert.match(result.answer, /bukan diagnosis/i);
  assert.equal(result.synthesis.ok, false);
});

test("does not mark answer safe when Groq evaluator requests revision", async () => {
  const providers = {
    cloudflare: async () => "CF",
    gemini: async ({ prompt }) => prompt.includes("JAWABAN CLOUDFLARE") ? "Draft" : "Gemini",
    groq: async ({ prompt }) => prompt.includes("DRAF JAWABAN") ? "STATUS: PERLU_REVISI\nCATATAN:\n- Klaim terlalu pasti\nREVISI_DISARANKAN:\nGanti kalimat." : "Groq"
  };
  const result = await runClinicalCopilotPipeline({ query: "Pertanyaan", providers });
  assert.equal(result.status, "PERLU_REVISI");
  assert.equal(result.evaluation.status, "PERLU_REVISI");
});

test("keeps status unverified when Groq evaluator fails or returns malformed output", async () => {
  const providers = {
    cloudflare: async () => "CF",
    gemini: async ({ prompt }) => prompt.includes("JAWABAN CLOUDFLARE") ? "Draft" : "Gemini",
    groq: async ({ prompt }) => prompt.includes("DRAF JAWABAN") ? "format tidak sesuai" : "Groq"
  };
  const result = await runClinicalCopilotPipeline({ query: "Pertanyaan", providers });
  assert.equal(result.status, "BELUM_TERVERIFIKASI");
  assert.equal(result.evaluation.ok, false);
});

test("returns explicit unavailable state when all parallel providers fail", async () => {
  const providers = {
    cloudflare: async () => { throw new Error("CF down"); },
    gemini: async () => { throw new Error("Gemini down"); },
    groq: async () => { throw new Error("Groq down"); }
  };
  const result = await runClinicalCopilotPipeline({ query: "Pertanyaan", providers });
  assert.equal(result.ok, false);
  assert.equal(result.status, "TIDAK_TERSEDIA");
  assert.equal(result.answer, "");
});

test("requires a non-empty query", async () => {
  await assert.rejects(
    runClinicalCopilotPipeline({ query: "  ", providers: { cloudflare: async () => "x" } }),
    error => error.code === "COPILOT_QUERY_REQUIRED"
  );
});
