/**
 * Privacy and human-review controls for clinical AI requests.
 * Direct identifiers are removed before provider adapters receive a payload.
 */
import { assertAiAllowedForArea } from "./ai-area-lock.js";

export const CLINICAL_AI_DRAFT_STATUS = "DRAFT_AI_PENDING_REVIEW";
export const CLINICAL_AI_DRAFT_NOTICE =
  "DRAF SEMENTARA BERBASIS AI — Wajib diverifikasi dan disempurnakan oleh Psikolog/Psikiater melalui sesi konseling dan wawancara langsung.";

export const CLINICAL_AI_SYSTEM_GUARDRAIL = `
PERAN DAN BATAS ETIKA:
- Anda adalah asisten pendukung penyusunan bahan asesmen awal, bukan pengambil keputusan klinis.
- Jangan menetapkan diagnosis definitif, menentukan risiko individual secara otomatis, atau meresepkan obat.
- Semua keluaran adalah DRAF AWAL yang wajib ditinjau, diverifikasi, dan disempurnakan Psikolog/Psikiater melalui konseling dan wawancara langsung.
- Bedakan fakta yang diberikan, hasil skoring, hipotesis, dan informasi yang belum diketahui.
- Jangan mengarang data, norma, cut-off, kutipan, referensi, judul jurnal, penulis, tahun, atau DOI.
- Jika referensi ilmiah tidak dapat diverifikasi, berikan kata kunci MeSH/Boolean untuk PubMed, PsycINFO, atau GARUDA.
- Gunakan bahasa Indonesia yang objektif, hati-hati, tidak menghakimi, dan jelaskan keterbatasan data.
`.trim();

const DIRECT_KEYS = /^(clientname|fullname|name|nickname|participantname|nik|kk|familycard|clientid|recordid|userid|sessionid|token|phone|mobile|whatsapp|email|address|birthdate|dateofbirth|photo(url)?|ktp(url)?|identity(document|url)?|signaturedataurl)$/i;
function normalizeKey(key) {
  return String(key || "").replace(/[^a-z]/gi, "").toLowerCase();
}
const TOKEN = {
  name: "[KLIEN]",
  nik: "[NIK_DISAMARKAN]",
  phone: "[KONTAK_DISAMARKAN]",
  email: "[EMAIL_DISAMARKAN]",
  address: "[ALAMAT_DISAMARKAN]",
  birth: "[TANGGAL_LAHIR_DISAMARKAN]",
  url: "[URL_IDENTITAS_DIHAPUS]"
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function redactText(value, names = []) {
  let text = String(value == null ? "" : value);
  for (const name of names) {
    const candidate = String(name || "").trim();
    if (candidate.length > 2) text = text.replace(new RegExp(escapeRegExp(candidate), "giu"), TOKEN.name);
  }
  return text
    .replace(/\b\d{16}\b/g, TOKEN.nik)
    .replace(/\b\d{16,20}\b/g, TOKEN.nik)
    .replace(/(?:\+?62|0)\s?8[1-9](?:[\s().-]?\d){6,11}\b/g, TOKEN.phone)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, TOKEN.email)
    .replace(/(?:tanggal\s*lahir|tgl\.?\s*lahir|ttl|lahir|dob|date\s*of\s*birth)\s*[:=-]?\s*(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/gi, "Tanggal lahir: " + TOKEN.birth)
    .replace(/\b(?:jalan|jl\.?|gang|gg\.?|dusun|rt\/rw)\s*[^,;\n]{3,100}/gi, TOKEN.address)
    .replace(/https?:\/\/[^\s)]+/gi, TOKEN.url);
}
function ageToBracket(age) {
  const number = Number(age);
  if (!Number.isFinite(number) || number <= 0 || number > 120) return "Tidak disebutkan";
  const lower = Math.floor(number / 5) * 5;
  return lower + "-" + (lower + 4) + " tahun";
}
function sanitizeValue(value, names, key = "", depth = 0) {
  if (depth > 12) return null;
  const normalizedKey = normalizeKey(key);
  if (DIRECT_KEYS.test(normalizedKey)) {
    if (/^(clientname|fullname|name|nickname|participantname)$/.test(normalizedKey)) return TOKEN.name;
    if (/^(nik|kk|familycard)$/.test(normalizedKey)) return TOKEN.nik;
    if (/phone|mobile|whatsapp/.test(normalizedKey)) return TOKEN.phone;
    if (/email/.test(normalizedKey)) return TOKEN.email;
    if (/address/.test(normalizedKey)) return TOKEN.address;
    if (/birth|dateofbirth/.test(normalizedKey)) return TOKEN.birth;
    return TOKEN.url;
  }
  if (typeof value === "string") return redactText(value, names);
  if (Array.isArray(value)) return value.slice(0, 500).map(item => sanitizeValue(item, names, "", depth + 1));
  if (value && typeof value === "object") {
    const out = {};
    for (const [childKey, childValue] of Object.entries(value)) {
      if (/^(photo|photos|imageUrl|imageURL|ktp|identityDocument|signatureDataUrl)$/i.test(childKey)) {
        out[childKey] = TOKEN.url;
      } else {
        out[childKey] = sanitizeValue(childValue, names, childKey, depth + 1);
      }
    }
    return out;
  }
  return value;
}

function collectNames(value, names = [], depth = 0) {
  if (!value || typeof value !== "object" || depth > 10) return names;
  for (const [key, child] of Object.entries(value)) {
    if (/^(clientname|fullname|name|nickname|participantname)$/.test(normalizeKey(key)) && typeof child === "string" && child.trim().length > 2) names.push(child.trim());
    else if (child && typeof child === "object") collectNames(child, names, depth + 1);
  }
  return [...new Set(names)];
}
export function sanitizeClinicalPayloadForAI(rawContext = {}, knownNames = []) {
  const names = [...new Set([
    ...collectNames(rawContext),
    ...(Array.isArray(knownNames) ? knownNames : [knownNames])
      .filter(name => typeof name === "string" && name.trim().length > 2)
      .map(name => name.trim())
  ])];
  const ageBracket = ageToBracket(rawContext.age);
  const payload = {};
  for (const [key, value] of Object.entries(rawContext || {})) {
    if (DIRECT_KEYS.test(normalizeKey(key))) continue;
    if (normalizeKey(key) === "age") continue;
    payload[key] = sanitizeValue(value, names, key);
  }
  payload.subjectToken = "[SUBJEK_ANONIM]";
  payload.ageBracket = ageBracket;
  payload._privacyMeta = {
    sanitizationApplied: true,
    directIdentifiersExcluded: true,
    sanitizedAt: new Date().toISOString()
  };
  return payload;
}

export function sanitizeClinicalTextForAI(value, knownNames = []) {
  return redactText(value, knownNames);
}

export function prepareGovernedAIRequest({ areaContext, consentRecord, rawClinicalData, featureType, clinicianId }) {
  assertAiAllowedForArea(areaContext);
  if (featureType !== "JOURNAL_SEARCH") {
    const accepted = consentRecord && (
      consentRecord.aiProcessingConsent === true ||
      consentRecord.aiProcessingConsent === "setuju" ||
      consentRecord.aiAnthropicConsent === "setuju"
    );
    const consentNote = String(consentRecord && (consentRecord.aiConsentNotes || consentRecord.aiAnthropicConsentNotes) || "").trim();
    if (!accepted || !consentNote) {
      const error = new Error("PRIVACY_BLOCK: Persetujuan pemrosesan AI yang spesifik belum tercatat.");
      error.code = "PRIVACY_BLOCK";
      error.status = 409;
      throw error;
    }
  }
  if (!clinicianId) {
    const error = new Error("AUTH_BLOCK: ID petugas/klinisi wajib disertakan untuk jejak audit.");
    error.code = "AUTH_BLOCK";
    error.status = 401;
    throw error;
  }
  const safePayload = featureType === "JOURNAL_SEARCH"
    ? { query: sanitizeClinicalTextForAI(rawClinicalData && rawClinicalData.query || "") }
    : sanitizeClinicalPayloadForAI(rawClinicalData || {});
  return {
    systemPrompt: CLINICAL_AI_SYSTEM_GUARDRAIL,
    payload: safePayload,
    governanceTag: {
      status: CLINICAL_AI_DRAFT_STATUS,
      disclaimer: CLINICAL_AI_DRAFT_NOTICE,
      triggeredBy: String(clinicianId).slice(0, 120),
      consentTimestamp: consentRecord && (consentRecord.consentedAt || consentRecord.updatedAt) || null,
      featureType
    }
  };
}
