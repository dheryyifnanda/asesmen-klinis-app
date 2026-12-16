/**
 * Governed multi-provider router. Sequential fallback is the default to avoid
 * disclosing the same clinical payload to multiple vendors unnecessarily.
 * Provider enablement must be separately approved in Worker secrets/vars.
 */
function asText(value) { return typeof value === "string" ? value.trim() : ""; }
function timeoutError(name, ms) {
  const error = new Error(name + " timeout after " + ms + "ms");
  error.code = "AI_PROVIDER_TIMEOUT";
  return error;
}
async function invokeWithTimeout(name, fn, args, timeoutMs) {
  let timer;
  const controller = new AbortController();
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(timeoutError(name, timeoutMs));
    }, timeoutMs);
  });
  try {
    const result = await Promise.race([
      Promise.resolve().then(() => fn({ ...args, signal: controller.signal })),
      timeout
    ]);
    if (typeof result !== "string" || !result.trim()) {
      const error = new Error(name + " returned an empty response");
      error.code = "AI_PROVIDER_EMPTY_RESPONSE";
      throw error;
    }
    return result.trim();
  } finally {
    clearTimeout(timer);
    if (!controller.signal.aborted) controller.abort();
  }
}

export async function runTriProviderAi({
  prompt, systemPrompt = "", preferredOrder = ["gemini", "groq", "cloudflare"],
  providers = {}, timeoutMs = 25000, strategy = "fallback"
}) {
  if (typeof prompt !== "string" || !prompt.trim()) {
    const error = new Error("PROMPT_REQUIRED: Teks prompt belum tersedia.");
    error.code = "PROMPT_REQUIRED";
    throw error;
  }
  const order = preferredOrder.filter((name, index, all) =>
    ["gemini", "groq", "cloudflare"].includes(name) && all.indexOf(name) === index &&
    typeof providers[name] === "function"
  );
  if (!order.length) {
    const error = new Error("NO_PROVIDER_CONFIGURED: Tidak ada provider yang disetujui dan siap.");
    error.code = "NO_PROVIDER_CONFIGURED";
    throw error;
  }
  const failures = [];
  if (strategy === "parallel") {
    const settled = await Promise.all(order.map(async name => {
      try {
        const output = await invokeWithTimeout(name, providers[name], { prompt, systemPrompt }, timeoutMs);
        return { ok: true, provider: name, output };
      } catch (error) {
        return { ok: false, provider: name, error: String(error && error.message || "provider failed"),
          code: String(error && error.code || "AI_PROVIDER_ERROR"), httpStatus: Number(error && error.httpStatus) || null };
      }
    }));
    const successes = settled.filter(item => item.ok);
    if (!successes.length) {
      const error = new Error("ALL_PROVIDERS_FAILED: " + settled.map(x => x.provider + ": " + x.error).join(" | "));
      error.code = "ALL_PROVIDERS_FAILED";
      error.failures = settled;
      throw error;
    }
    return { ok: true, output: successes[0].output, provider: successes[0].provider,
      successfulProviders: successes.map(x => x.provider), failures: settled.filter(x => !x.ok) };
  }
  for (const name of order) {
    try {
      const output = await invokeWithTimeout(name, providers[name], { prompt, systemPrompt }, timeoutMs);
      return { ok: true, output, provider: name, fallbackUsed: failures.length > 0, failures };
    } catch (error) {
      failures.push({ provider: name, code: String(error && error.code || "AI_PROVIDER_ERROR"),
        httpStatus: Number(error && error.httpStatus) || null,
        error: String(error && error.message || "provider failed").slice(0, 240) });
    }
  }
  const error = new Error("ALL_PROVIDERS_FAILED: " + failures.map(x => x.provider + ": " + x.error).join(" | "));
  error.code = "ALL_PROVIDERS_FAILED";
  error.failures = failures;
  throw error;
}

export function createGeminiAdapter({ apiKey, model = "gemini-2.5-flash" } = {}) {
  return async ({ prompt, systemPrompt, signal }) => {
    if (!asText(apiKey)) throw new Error("GEMINI_API_KEY_NOT_CONFIGURED");
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST", signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 8192, temperature: 0.2 }
      })
    });
    if (!response.ok) {
      const error = new Error("Gemini HTTP " + response.status);
      error.httpStatus = response.status;
      error.code = response.status === 403 ? "AI_PROVIDER_FORBIDDEN" : response.status === 429 ? "AI_PROVIDER_RATE_LIMITED" : "AI_PROVIDER_REQUEST_FAILED";
      throw error;
    }
    const data = await response.json();
    const text = (data && data.candidates && data.candidates[0] && data.candidates[0].content &&
      data.candidates[0].content.parts || []).map(part => part.text || "").join("").trim();
    if (!text) throw new Error("Gemini returned an empty response");
    return text;
  };
}

export function createGroqAdapter({ apiKey, model = "llama-3.3-70b-versatile" } = {}) {
  return async ({ prompt, systemPrompt, signal }) => {
    if (!asText(apiKey)) throw new Error("GROQ_API_KEY_NOT_CONFIGURED");
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST", signal, headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
      body: JSON.stringify({
        model, temperature: 0.2, max_tokens: 8192,
        messages: [...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []), { role: "user", content: prompt }]
      })
    });
    if (!response.ok) {
      const error = new Error("Groq HTTP " + response.status);
      error.httpStatus = response.status;
      error.code = response.status === 403 ? "AI_PROVIDER_FORBIDDEN" : response.status === 429 ? "AI_PROVIDER_RATE_LIMITED" : "AI_PROVIDER_REQUEST_FAILED";
      throw error;
    }
    const data = await response.json();
    const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (typeof text !== "string" || !text.trim()) throw new Error("Groq returned an empty response");
    return text.trim();
  };
}

export function createCloudflareAiAdapter({ aiBinding, model = "@cf/meta/llama-3.1-8b-instruct" } = {}) {
  return async ({ prompt, systemPrompt }) => {
    if (!aiBinding || typeof aiBinding.run !== "function") throw new Error("CLOUDFLARE_AI_BINDING_UNAVAILABLE");
    const data = await aiBinding.run(model, {
      messages: [...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []), { role: "user", content: prompt }],
      max_tokens: 8192, temperature: 0.2
    });
    const text = data && (data.response || data.result && data.result.response);
    if (typeof text !== "string" || !text.trim()) throw new Error("Cloudflare AI returned an empty response");
    return text.trim();
  };
}
