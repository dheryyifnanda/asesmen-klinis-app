export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/login" && request.method === "POST") return handleLogin(request, env);
    if (url.pathname === "/api/counselor-profile" && request.method === "GET") return handleGetCounselorProfile(request, env);
    if (url.pathname === "/api/counselor-profile" && request.method === "POST") return handleSaveCounselorProfile(request, env);
    if (url.pathname === "/api/client-share" && request.method === "POST") return handleCreateClientShare(request, env);
    if (url.pathname === "/api/client-session" && request.method === "GET") return handleGetClientSession(request, url, env);
    if (url.pathname === "/api/client-session" && request.method === "POST") return handleSaveClientProgress(request, env);
    if (url.pathname === "/api/allow-session" && request.method === "POST") return handleAllowSession(request, env);

    if (env.ASSETS) {
      const response = await env.ASSETS.fetch(request);
      const headers = new Headers(response.headers);
      headers.set("Referrer-Policy", "no-referrer");
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    return new Response("Not Found", { status: 404, headers: securityHeaders() });
  }
};

function securityHeaders() {
  return {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Pragma": "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff"
  };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: securityHeaders() });
}

async function readJson(request, maxBytes = 262144) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > maxBytes) return { error: "Ukuran permintaan terlalu besar." };
  const text = await request.text();
  if (text.length > maxBytes) return { error: "Ukuran permintaan terlalu besar." };
  try { return { body: text ? JSON.parse(text) : {} }; }
  catch (_) { return { error: "Format JSON tidak valid." }; }
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function validClientId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value);
}

function getBearerToken(request) {
  const match = (request.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function createToken(payloadObj, secret) {
  if (!secret) throw new Error("TOKEN_SECRET is not configured");
  const data = new TextEncoder().encode(JSON.stringify(payloadObj));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, data);
  return btoa(String.fromCharCode(...data)) + "." + btoa(String.fromCharCode(...new Uint8Array(sig)));
}

async function verifyToken(token, secret) {
  try {
    if (!secret || !token || token.length > 4096) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const payload = Uint8Array.from(atob(parts[0]), c => c.charCodeAt(0));
    const signature = Uint8Array.from(atob(parts[1]), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("HMAC", key, signature, payload)) return null;
    const value = JSON.parse(new TextDecoder().decode(payload));
    return Number.isFinite(value.exp) && Date.now() <= value.exp ? value : null;
  } catch (_) { return null; }
}

async function authenticateCounselor(request, env) {
  const verified = await verifyToken(getBearerToken(request), env.TOKEN_SECRET);
  return verified && verified.role === "counselor" ? verified : null;
}

async function verifyClientShareToken(clientId, token, env) {
  if (!token || token.length < 40 || token.length > 80 || !/^[A-Za-z0-9_-]+$/.test(token)) return false;
  const raw = await env.ASESMEN_KV.get("client-share:" + clientId);
  if (!raw) return false;
  let stored;
  try { stored = JSON.parse(raw); } catch (_) { return false; }
  return safeEqual(await sha256Hex(token), stored.tokenHash || "");
}

async function authorizeClientRequest(request, clientId, env) {
  if (await authenticateCounselor(request, env)) return "counselor";
  const token = request.headers.get("X-Client-Share-Token") || "";
  if (await verifyClientShareToken(clientId, token, env)) return "client";
  return null;
}

async function loginRateKey(request, username) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  return "login-attempt:" + await sha256Hex(ip);
}

async function isLoginRateLimited(request, username, env) {
  const key = await loginRateKey(request, username);
  const raw = await env.ASESMEN_KV.get(key);
  let entry = null;
  try { entry = raw ? JSON.parse(raw) : null; } catch (_) {}
  if (!entry || !Number.isFinite(entry.startedAt) || Date.now() - entry.startedAt >= 900000) return false;
  return Number(entry.attempts) >= 8;
}

async function recordLoginFailure(request, username, env) {
  const key = await loginRateKey(request, username);
  const raw = await env.ASESMEN_KV.get(key);
  let entry = null;
  try { entry = raw ? JSON.parse(raw) : null; } catch (_) {}
  if (!entry || !Number.isFinite(entry.startedAt) || Date.now() - entry.startedAt >= 900000) {
    entry = { startedAt: Date.now(), attempts: 0 };
  }
  entry.attempts += 1;
  await env.ASESMEN_KV.put(key, JSON.stringify(entry), { expirationTtl: 900 });
}

async function handleLogin(request, env) {
  const parsed = await readJson(request, 8192);
  if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
  const body = parsed.body || {};
  const username = String(body.username || "").trim().slice(0, 150);
  const password = String(body.password || "");
  if (!env.COUNSELOR_USERNAME || !env.COUNSELOR_PASSWORD || !env.TOKEN_SECRET) {
    return jsonResponse({ ok: false, message: "Autentikasi belum dikonfigurasi." }, 503);
  }
  if (await isLoginRateLimited(request, username, env)) {
    return jsonResponse({ ok: false, message: "Terlalu banyak percobaan login. Coba lagi setelah 15 menit." }, 429);
  }
  const expectedUser = String(env.COUNSELOR_USERNAME).trim();
  if (username.toLowerCase() !== expectedUser.toLowerCase() || password !== String(env.COUNSELOR_PASSWORD)) {
    await recordLoginFailure(request, username, env);
    return jsonResponse({ ok: false, message: "User atau password konselor tidak valid." }, 401);
  }
  await env.ASESMEN_KV.delete(await loginRateKey(request, username));
  const token = await createToken({ role: "counselor", user: expectedUser, exp: Date.now() + 43200000 }, env.TOKEN_SECRET);
  return jsonResponse({ ok: true, token, user: expectedUser });
}


function defaultCounselorProfile() {
  return { name: "Dhery.Finanda", photoDataUrl: "", updatedAt: null };
}

async function handleGetCounselorProfile(request, env) {
  if (!await authenticateCounselor(request, env)) {
    return jsonResponse({ ok: false, message: "Sesi login konselor tidak valid atau kedaluwarsa." }, 401);
  }
  const raw = await env.ASESMEN_KV.get("counselor:profile");
  let profile = defaultCounselorProfile();
  try {
    if (raw) profile = Object.assign(profile, JSON.parse(raw));
  } catch (_) {
    return jsonResponse({ ok: false, message: "Data profil konselor tidak dapat dibaca." }, 500);
  }
  return jsonResponse({ ok: true, profile });
}

async function handleSaveCounselorProfile(request, env) {
  if (!await authenticateCounselor(request, env)) {
    return jsonResponse({ ok: false, message: "Sesi login konselor tidak valid atau kedaluwarsa." }, 401);
  }
  const parsed = await readJson(request, 750000);
  if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
  const body = parsed.body || {};
  const name = String(body.name || "").trim();
  if (name.length < 2 || name.length > 120) {
    return jsonResponse({ ok: false, message: "Nama konselor harus berisi 2 sampai 120 karakter." }, 400);
  }

  const raw = await env.ASESMEN_KV.get("counselor:profile");
  let current = defaultCounselorProfile();
  try {
    if (raw) current = Object.assign(current, JSON.parse(raw));
  } catch (_) {
    return jsonResponse({ ok: false, message: "Data profil konselor tidak dapat dibaca." }, 500);
  }

  let photoDataUrl = current.photoDataUrl || "";
  if (body.photoDataUrl !== undefined && body.photoDataUrl !== null && body.photoDataUrl !== "") {
    const validPhoto = typeof body.photoDataUrl === "string" &&
      body.photoDataUrl.length <= 700000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(body.photoDataUrl);
    if (!validPhoto) {
      return jsonResponse({ ok: false, message: "Foto profil tidak valid atau terlalu besar. Silakan pilih foto lain." }, 400);
    }
    photoDataUrl = body.photoDataUrl;
  }

  const profile = { name, photoDataUrl, updatedAt: new Date().toISOString() };
  await env.ASESMEN_KV.put("counselor:profile", JSON.stringify(profile));
  return jsonResponse({ ok: true, profile });
}

function defaultClientRecord(clientId) {
  return { clientId, clientName: "", allowedSession: "sesi1", completedSessions: [], lockedByName: false, updatedAt: new Date().toISOString() };
}

async function handleCreateClientShare(request, env) {
  if (!await authenticateCounselor(request, env)) return jsonResponse({ ok: false, message: "Autentikasi konselor diperlukan." }, 401);
  const parsed = await readJson(request, 8192);
  if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
  const clientId = String((parsed.body || {}).clientId || "").trim();
  if (!validClientId(clientId)) return jsonResponse({ ok: false, message: "ID klien tidak valid." }, 400);

  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const tokenHash = await sha256Hex(token);
  await env.ASESMEN_KV.put("client-share:" + clientId, JSON.stringify({ tokenHash, createdAt: new Date().toISOString() }));
  return jsonResponse({ ok: true, clientId, token });
}

async function handleGetClientSession(request, url, env) {
  const clientId = (url.searchParams.get("clientId") || "").trim();
  if (!validClientId(clientId)) return jsonResponse({ ok: false, message: "clientId tidak valid." }, 400);
  if (!await authorizeClientRequest(request, clientId, env)) {
    return jsonResponse({ ok: false, message: "Link akses klien tidak valid atau sudah diganti." }, 401);
  }
  const raw = await env.ASESMEN_KV.get("client:" + clientId);
  let record;
  try { record = raw ? JSON.parse(raw) : defaultClientRecord(clientId); }
  catch (_) { return jsonResponse({ ok: false, message: "Data klien tidak dapat dibaca." }, 500); }
  return jsonResponse({ ok: true, record });
}

async function handleSaveClientProgress(request, env) {
  const parsed = await readJson(request, 262144);
  if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
  const body = parsed.body || {};
  const clientId = String(body.clientId || "").trim();
  const clientName = String(body.clientName || "").trim();
  const sessionKey = String(body.sessionKey || "").trim();
  const completed = body.completed === true;
  if (!validClientId(clientId) || !["sesi1", "sesi2", "sesi3"].includes(sessionKey)) {
    return jsonResponse({ ok: false, message: "Data sesi tidak valid." }, 400);
  }
  if (clientName.length > 160) return jsonResponse({ ok: false, message: "Nama klien terlalu panjang." }, 400);
  if (!await authorizeClientRequest(request, clientId, env)) {
    return jsonResponse({ ok: false, message: "Link akses klien tidak valid atau sudah diganti." }, 401);
  }

  const raw = await env.ASESMEN_KV.get("client:" + clientId);
  let record;
  try { record = raw ? JSON.parse(raw) : defaultClientRecord(clientId); }
  catch (_) { return jsonResponse({ ok: false, message: "Data klien tidak dapat dibaca." }, 500); }
  if (record.allowedSession !== sessionKey) {
    return jsonResponse({ ok: false, message: "Sesi ini tidak sedang diizinkan oleh konselor." }, 403);
  }
  if (clientName) {
    if (record.lockedByName && record.clientName && record.clientName.toLowerCase() !== clientName.toLowerCase()) {
      return jsonResponse({ ok: false, message: "Nama klien tidak sesuai dengan sesi yang terkunci." }, 403);
    }
    record.clientName = clientName;
    record.lockedByName = true;
  }
  if (completed) {
    if (!Array.isArray(record.completedSessions)) record.completedSessions = [];
    if (!record.completedSessions.includes(sessionKey)) record.completedSessions.push(sessionKey);
    record.allowedSession = "none";
  }
  if (body.submission !== null && body.submission !== undefined) {
    if (typeof body.submission !== "object" || Array.isArray(body.submission)) {
      return jsonResponse({ ok: false, message: "Format hasil asesmen tidak valid." }, 400);
    }
    await env.ASESMEN_KV.put("submission:" + clientId + ":" + sessionKey + ":" + Date.now(), JSON.stringify({
      clientId, clientName: record.clientName, sessionKey, submission: body.submission, savedAt: new Date().toISOString()
    }));
  }
  record.updatedAt = new Date().toISOString();
  await env.ASESMEN_KV.put("client:" + clientId, JSON.stringify(record));
  return jsonResponse({ ok: true, record });
}

async function handleAllowSession(request, env) {
  if (!await authenticateCounselor(request, env)) {
    return jsonResponse({ ok: false, message: "Sesi login konselor tidak valid atau kedaluwarsa." }, 401);
  }
  const parsed = await readJson(request, 8192);
  if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
  const body = parsed.body || {};
  const clientId = String(body.clientId || "").trim();
  const targetSession = String(body.targetSession || "sesi1").trim();
  if (!validClientId(clientId) || !["sesi1", "sesi2", "sesi3"].includes(targetSession)) {
    return jsonResponse({ ok: false, message: "Parameter tidak valid." }, 400);
  }
  const raw = await env.ASESMEN_KV.get("client:" + clientId);
  let record;
  try { record = raw ? JSON.parse(raw) : defaultClientRecord(clientId); }
  catch (_) { return jsonResponse({ ok: false, message: "Data klien tidak dapat dibaca." }, 500); }
  record.allowedSession = targetSession;
  record.updatedAt = new Date().toISOString();
  await env.ASESMEN_KV.put("client:" + clientId, JSON.stringify(record));
  return jsonResponse({ ok: true, record });
}
