// General-purpose assistant adapters. These providers are isolated from all clinical AI routes.
// Each provider is disabled unless its dedicated AI_ASSISTANT_*_ENABLED flag is true.
const PROVIDER_ORDER = ["openai", "gemini", "cloudflare"];

function enabled(value) {
  return String(value || "false").toLowerCase() === "true";
}

export function assistantProviderStatus(env = {}) {
  const providers = {
    openai: {
      enabled: enabled(env.AI_ASSISTANT_OPENAI_ENABLED),
      credentialConfigured: Boolean(String(env.OPENAI_API_KEY || "").trim()),
      model: String(env.AI_ASSISTANT_OPENAI_MODEL || "gpt-4.1-mini"),
      integrationImplemented: true
    },
    // Anthropic is explicitly excluded by the owner for this assistant.
    // Do not inspect its secret or allow an environment flag to re-enable it.
    anthropic: {
      enabled: false,
      credentialConfigured: false,
      model: String(env.AI_ASSISTANT_ANTHROPIC_MODEL || "claude-haiku-4-5-20251001"),
      integrationImplemented: false,
      available: false,
      reason: "excluded_by_owner"
    },
    gemini: {
      enabled: enabled(env.AI_ASSISTANT_GEMINI_ENABLED),
      credentialConfigured: Boolean(String(env.GEMINI_API_KEY || "").trim()),
      model: String(env.AI_ASSISTANT_GEMINI_MODEL || "gemini-2.5-flash"),
      integrationImplemented: true
    },
    cloudflare: {
      enabled: enabled(env.AI_ASSISTANT_CLOUDFLARE_ENABLED),
      credentialConfigured: Boolean(env.AI && typeof env.AI.run === "function"),
      model: String(env.AI_ASSISTANT_CLOUDFLARE_MODEL || ""),
      integrationImplemented: true
    }
  };

  for (const [name, item] of Object.entries(providers)) {
    if (name === "anthropic") continue;
    item.available = item.enabled && item.credentialConfigured &&
      (name !== "cloudflare" || Boolean(item.model.trim()));
    item.reason = item.available ? "ready" :
      !item.enabled ? "disabled_by_owner" :
      !item.credentialConfigured ? "missing_credential_or_binding" :
      "missing_model_configuration";
  }
  return {
    providers,
    available: PROVIDER_ORDER.filter(name => providers[name].available),
    order: PROVIDER_ORDER
  };
}

function createTimeout(timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return { controller, clear: () => clearTimeout(timer) };
}

async function readProviderJson(response, provider) {
  let data;
  try { data = await response.json(); }
  catch (_) {
    const error = new Error("Respons " + provider + " bukan JSON yang valid.");
    error.code = "ASSISTANT_INVALID_PROVIDER_RESPONSE";
    error.httpStatus = response.status;
    throw error;
  }
  if (!response.ok) {
    const status = Number(response.status) || 0;
    const error = new Error(
      status === 401 || status === 403 ? "Kredensial atau izin provider " + provider + " ditolak." :
      status === 404 ? "Model atau endpoint provider " + provider + " tidak ditemukan." :
      status === 429 ? "Kuota atau batas laju provider " + provider + " tercapai." :
      status >= 500 ? "Layanan provider " + provider + " sedang bermasalah." :
      "Provider " + provider + " menolak permintaan."
    );
    error.code = status === 401 || status === 403 ? "ASSISTANT_PROVIDER_AUTH_FAILED" :
      status === 404 ? "ASSISTANT_PROVIDER_MODEL_NOT_FOUND" :
      status === 429 ? "ASSISTANT_PROVIDER_RATE_LIMITED" :
      status >= 500 ? "ASSISTANT_PROVIDER_UNAVAILABLE" : "ASSISTANT_PROVIDER_REQUEST_FAILED";
    error.httpStatus = status;
    const providerError = data && (data.error || data.message);
    const providerType = providerError && (providerError.type || providerError.code);
    if (typeof providerType === "string" && /^[a-zA-Z0-9_.-]{1,80}$/.test(providerType)) {
      error.providerErrorType = providerType;
    }
    throw error;
  }
  return data;
}

function extractText(provider, data) {
  let text = "";
  if (provider === "openai") {
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    text = typeof content === "string" ? content :
      Array.isArray(content) ? content.map(part => part && part.text || "").join("\n") : "";
  } else if (provider === "anthropic") {
    text = (Array.isArray(data && data.content) ? data.content : [])
      .filter(part => part && part.type === "text").map(part => String(part.text || "")).join("\n");
  } else if (provider === "gemini") {
    text = (data && data.candidates && data.candidates[0] && data.candidates[0].content &&
      Array.isArray(data.candidates[0].content.parts) ? data.candidates[0].content.parts : [])
      .map(part => String(part && part.text || "")).join("\n");
  } else if (provider === "cloudflare") {
    text = typeof data === "string" ? data : String(data && (data.response || data.result && data.result.response) || "");
  }
  text = String(text || "").trim();
  if (!text) {
    const error = new Error("Provider " + provider + " tidak menghasilkan jawaban teks.");
    error.code = "ASSISTANT_EMPTY_PROVIDER_RESPONSE";
    throw error;
  }
  return text;
}

export async function callGeneralAssistantProvider(provider, env, messages, options = {}) {
  const status = assistantProviderStatus(env);
  const config = status.providers[provider];
  if (!config || !config.available) {
    const error = new Error("Provider " + provider + " belum diaktifkan atau belum dikonfigurasi.");
    error.code = "ASSISTANT_PROVIDER_NOT_READY";
    throw error;
  }
  const maxTokens = Math.min(1800, Math.max(128, Number(options.maxOutputTokens) || 1200));
  const timeoutMs = Math.min(30000, Math.max(5000, Number(options.timeoutMs) || 20000));
  const { controller, clear } = createTimeout(timeoutMs);
  const system = String(options.systemInstruction || "Anda adalah asisten umum yang membantu secara akurat, jelas, dan sopan. Jangan mengaku mengakses data aplikasi. Jangan membuat diagnosis atau keputusan klinis. Untuk pertanyaan psikologi, berikan informasi edukatif umum dan sarankan konsultasi profesional bila diperlukan.");
  try {
    let data;
    if (provider === "openai") {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: "Bearer " + env.OPENAI_API_KEY.trim() },
        body: JSON.stringify({
          model: config.model,
          messages: [{ role: "system", content: system }, ...messages],
          max_completion_tokens: maxTokens
        }),
        signal: controller.signal
      });
      data = await readProviderJson(response, provider);
    } else if (provider === "anthropic") {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY.trim(),
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: maxTokens,
          system,
          messages: messages.map(message => ({ role: message.role, content: message.content }))
        }),
        signal: controller.signal
      });
      data = await readProviderJson(response, provider);
    } else if (provider === "gemini") {
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(config.model) + ":generateContent";
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY.trim() },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map(message => ({
            role: message.role === "assistant" ? "model" : "user",
            parts: [{ text: message.content }]
          })),
          generationConfig: { maxOutputTokens: maxTokens, temperature: 0.4 }
        }),
        signal: controller.signal
      });
      data = await readProviderJson(response, provider);
    } else if (provider === "cloudflare") {
      data = await env.AI.run(config.model, {
        messages: [{ role: "system", content: system }, ...messages],
        max_tokens: maxTokens
      }, { signal: controller.signal });
    } else {
      const error = new Error("Provider tidak didukung.");
      error.code = "ASSISTANT_PROVIDER_UNSUPPORTED";
      throw error;
    }
    return { provider, model: config.model, text: extractText(provider, data) };
  } catch (cause) {
    if (cause && cause.name === "AbortError") {
      const error = new Error("Provider " + provider + " melewati batas waktu.");
      error.code = "ASSISTANT_PROVIDER_TIMEOUT";
      throw error;
    }
    if (cause && cause.code) throw cause;
    const error = new Error("Koneksi ke provider " + provider + " gagal.");
    error.code = "ASSISTANT_PROVIDER_NETWORK_ERROR";
    throw error;
  } finally {
    clear();
  }
}

export function getGeneralAssistantProviderOrder(env = {}) {
  const status = assistantProviderStatus(env);
  const configured = String(env.AI_ASSISTANT_AUTO_ORDER || PROVIDER_ORDER.join(","))
    .split(",").map(value => value.trim().toLowerCase()).filter(value => PROVIDER_ORDER.includes(value));
  return configured.filter((name, index) => status.providers[name].available && configured.indexOf(name) === index);
}
