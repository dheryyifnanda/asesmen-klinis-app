// strict-clinical-ai-gate.js
// Server-side fail-closed governance gate for asesmen-klinis-app v1.44.
import { isAiBlockedArea } from "./ai-area-lock.js";

const RELEASE_META = Object.freeze({ appVersion: "1.44", androidVersionCode: 25 });
export const SUPPORTED_FIVE_PROVIDERS = Object.freeze([
  "gemini", "grok", "qwen", "openrouter", "xai"
]);

function parseBoolEnv(value, defaultValue = false) {
  if (value === undefined || value === null || value === "") return defaultValue;
  return String(value).trim().toLowerCase() === "true";
}

export function parseApprovedProviderList(csv) {
  return [...new Set(String(csv ?? "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean))];
}

export const parseActiveProviderList = parseApprovedProviderList;

export function evaluateStrictClinicalGate(requestCtx = {}, env = {}) {
  const deny = (httpStatus, code, reason, provider = null) => ({
    allowed: false, httpStatus, code, reason, provider, draftOnly: true,
    fallbackAllowed: false, releaseMeta: RELEASE_META
  });
  if (!parseBoolEnv(env.AI_ENABLED, false)) {
    return deny(403, "AI_DISABLED_IN_CONFIG", "Sakelar AI belum aktif pada konfigurasi.");
  }
  if (!parseBoolEnv(env.CLINICAL_GATE_ENABLED, true)) {
    return deny(403, "CLINICAL_GATE_DISABLED_IN_CONFIG", "Gerbang klinis dinonaktifkan pada konfigurasi.");
  }
  const isPreview = parseBoolEnv(env.IS_PREVIEW, false) ||
    String(env.APP_ENV ?? "").trim().toLowerCase() === "preview";
  if (isPreview && !parseBoolEnv(env.PREVIEW_AI_ISOLATED_ENABLED, false)) {
    return deny(403, "PREVIEW_ISOLATED", "Lingkungan preview terisolasi dan tidak diizinkan mengakses jalur produksi.");
  }
  if (isAiBlockedArea(requestCtx.areaContext || requestCtx)) {
    return deny(403, "AI_AREA_BLOCKED",
      "AI dilarang pada Lembar Kerja Ringkasan dan Rekam Klien; sinkronisasi ke Hasil Asesmen hanya dilakukan oleh sistem.");
  }
  const mode = String(requestCtx.mode || "clinical").trim().toLowerCase();
  const isClinicalData = requestCtx.isClinicalData !== false && mode !== "copilot";
  if (requestCtx.clinicalRoleVerified !== true) {
    return deny(403, "CLINICAL_GATE_CLOSED", "Otorisasi klinis belum terverifikasi.");
  }
  if (isClinicalData && requestCtx.consentVerified !== true) {
    return deny(403, "BACKEND_CONSENT_REQUIRED", "Persetujuan pemrosesan data klien belum tervalidasi di backend.");
  }
  if (isClinicalData && requestCtx.piiSanitizedBackend !== true) {
    return deny(403, "BACKEND_PII_SANITIZATION_REQUIRED", "Payload belum melewati sanitasi PII di backend.");
  }
  if (requestCtx.hmacValid !== true) {
    return deny(401, "HMAC_SIGNATURE_INVALID", "Tanda tangan HMAC tidak valid atau hilang.");
  }
  if (requestCtx.checkpointValid !== true) {
    return deny(409, "SESSION_CHECKPOINT_INVALID", "Checkpoint sesi tidak valid atau tidak sinkron.");
  }
  const provider = String(requestCtx.requestedProvider ?? "").trim().toLowerCase();
  if (!provider) return deny(400, "PROVIDER_NOT_SPECIFIED", "Provider AI belum ditentukan.");
  if (!SUPPORTED_FIVE_PROVIDERS.includes(provider)) {
    return deny(400, "PROVIDER_UNSUPPORTED", `Provider '${provider}' tidak didukung.`, provider);
  }
  const activeProviders = parseActiveProviderList(env.ACTIVE_AI_PROVIDERS);
  if (!activeProviders.includes(provider)) {
    return deny(428, "PROVIDER_INACTIVE_OR_VALIDATION_PENDING", `Provider '${provider}' tidak tercantum pada ACTIVE_AI_PROVIDERS.`, provider);
  }
  const policyMap = requestCtx.providerApprovalMap && typeof requestCtx.providerApprovalMap === "object"
    ? requestCtx.providerApprovalMap : {};
  const policy = policyMap[provider] && typeof policyMap[provider] === "object" ? policyMap[provider] : {};
  if (policy.providerValidated !== true) {
    return deny(428, "PROVIDER_INACTIVE_OR_VALIDATION_PENDING", `Validasi teknis provider '${provider}' belum disetujui.`, provider);
  }
  if (isClinicalData) {
    const dpaApprovedProviders = parseApprovedProviderList(env.DPA_APPROVED_PROVIDERS);
    if (!dpaApprovedProviders.includes(provider) || policy.dpaApproved !== true) {
      return deny(428, "PROVIDER_DPA_PENDING",
        `DPA provider '${provider}' belum disetujui. Data klinis tidak dikirim dan tidak ada fallback.`, provider);
    }
    if (policy.clinicalScopeAllowed !== true) {
      return deny(428, "PROVIDER_CLINICAL_SCOPE_PENDING",
        `Ruang lingkup klinis provider '${provider}' belum disetujui.`, provider);
    }
  }
  if (requestCtx.containsSensitiveMedia === true &&
      (policy.sensitiveMediaScopeAllowed !== true ||
       !parseBoolEnv(env.CLINICAL_AI_ALLOW_SENSITIVE_MEDIA, false))) {
    return deny(428, "PROVIDER_SENSITIVE_MEDIA_SCOPE_PENDING",
      `Ruang lingkup media sensitif provider '${provider}' belum disetujui.`, provider);
  }
  return {
    allowed: true, httpStatus: 200, code: "CLINICAL_GATE_OPEN",
    reason: `Gerbang AI terbuka untuk provider '${provider}'; keluaran klinis hanya draf sementara.`,
    provider, draftOnly: isClinicalData, fallbackAllowed: false, releaseMeta: RELEASE_META
  };
}

export async function invokeApprovedProviderOnce({ requestCtx, env, sanitizedPayload, executor } = {}) {
  const gate = evaluateStrictClinicalGate(requestCtx, env);
  if (!gate.allowed) {
    return {
      ok: false, status: gate.httpStatus,
      body: {
        ok: false, aiActive: false, clinicalGateOpen: false, draftOnly: true,
        provider: gate.provider, fallbackUsed: false, code: gate.code, message: gate.reason,
        version: RELEASE_META.appVersion, androidVersionCode: RELEASE_META.androidVersionCode
      }
    };
  }
  if (typeof executor !== "function") {
    return {
      ok: false, status: 500,
      body: {
        ok: false, aiActive: false, clinicalGateOpen: false, draftOnly: gate.draftOnly,
        provider: gate.provider, fallbackUsed: false, code: "PROVIDER_EXECUTOR_MISSING",
        message: "Executor provider belum terkonfigurasi.",
        version: RELEASE_META.appVersion, androidVersionCode: RELEASE_META.androidVersionCode
      }
    };
  }
  const data = await executor(gate.provider, sanitizedPayload);
  return {
    ok: true, status: 200,
    body: {
      ok: true, aiActive: true, clinicalGateOpen: true, draftOnly: gate.draftOnly,
      provider: gate.provider, fallbackUsed: false, code: gate.code, data,
      version: RELEASE_META.appVersion, androidVersionCode: RELEASE_META.androidVersionCode
    }
  };
}
