export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/login" && request.method === "POST") {
      return handleLogin(request, env);
    }
    if (url.pathname === "/api/client-session" && request.method === "GET") {
      return handleGetClientSession(url, env);
    }
    if (url.pathname === "/api/client-session" && request.method === "POST") {
      return handleSaveClientProgress(request, env);
    }
    if (url.pathname === "/api/allow-session" && request.method === "POST") {
      return handleAllowSession(request, env);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  }
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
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

async function handleLogin(request, env) {
  const body = await request.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  const password = String(body.password || "");
  const pin = String(body.pin || "").trim();
  if (!env.COUNSELOR_USERNAME || !env.COUNSELOR_PASSWORD || !env.COUNSELOR_PIN || !env.TOKEN_SECRET) {
    return jsonResponse({ ok: false, message: "Autentikasi belum dikonfigurasi." }, 503);
  }
  const expectedUser = String(env.COUNSELOR_USERNAME).trim();
  if (username.toLowerCase() !== expectedUser.toLowerCase() ||
      password !== String(env.COUNSELOR_PASSWORD) ||
      pin !== String(env.COUNSELOR_PIN).trim()) {
    return jsonResponse({ ok: false, message: "User, password, atau PIN konselor tidak valid." }, 401);
  }
  const token = await createToken({ role: "counselor", user: expectedUser, exp: Date.now() + 43200000 }, env.TOKEN_SECRET);
  return jsonResponse({ ok: true, token, user: expectedUser });
}

function defaultClientRecord(clientId) {
  return {
    clientId,
    clientName: "",
    allowedSession: "sesi1",
    completedSessions: [],
    lockedByName: false,
    updatedAt: new Date().toISOString()
  };
}

async function handleGetClientSession(url, env) {
  const clientId = (url.searchParams.get("clientId") || "").trim();
  if (!clientId) {
    return jsonResponse({ ok: false, message: "clientId wajib diisi." }, 400);
  }
  const raw = await env.ASESMEN_KV.get(`client:${clientId}`);
  const record = raw ? JSON.parse(raw) : defaultClientRecord(clientId);
  return jsonResponse({ ok: true, record });
}

async function handleSaveClientProgress(request, env) {
  const body = await request.json().catch(() => ({}));
  const clientId = String(body.clientId || "").trim();
  const clientName = String(body.clientName || "").trim();
  const sessionKey = String(body.sessionKey || "").trim();
  const completed = Boolean(body.completed);

  if (!clientId || !sessionKey) {
    return jsonResponse({ ok: false, message: "Data sesi tidak lengkap." }, 400);
  }

  const raw = await env.ASESMEN_KV.get(`client:${clientId}`);
  const record = raw ? JSON.parse(raw) : defaultClientRecord(clientId);

  if (clientName) {
    if (record.lockedByName && record.clientName && record.clientName.toLowerCase() !== clientName.toLowerCase()) {
      return jsonResponse({ ok: false, message: "Nama klien tidak sesuai dengan sesi yang terkunci." }, 403);
    }
    record.clientName = clientName;
    record.lockedByName = true;
  }

  if (completed && !record.completedSessions.includes(sessionKey)) {
    record.completedSessions.push(sessionKey);
    record.allowedSession = "none";
  }

  if (body.submission) {
    await env.ASESMEN_KV.put(
      `submission:${clientId}:${sessionKey}:${Date.now()}`,
      JSON.stringify({
        clientId,
        clientName: record.clientName,
        sessionKey,
        submission: body.submission,
        savedAt: new Date().toISOString()
      })
    );
  }

  record.updatedAt = new Date().toISOString();
  await env.ASESMEN_KV.put(`client:${clientId}`, JSON.stringify(record));
  return jsonResponse({ ok: true, record });
}

async function handleAllowSession(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  const verified = await verifyToken(token, env.TOKEN_SECRET);
  if (!verified || verified.role !== "counselor") {
    return jsonResponse({ ok: false, message: "Sesi login konselor tidak valid atau kedaluwarsa." }, 401);
  }

  const body = await request.json().catch(() => ({}));
  const clientId = String(body.clientId || "").trim();
  const targetSession = String(body.targetSession || "sesi1").trim();

  if (!clientId || !["sesi1", "sesi2", "sesi3"].includes(targetSession)) {
    return jsonResponse({ ok: false, message: "Parameter tidak valid." }, 400);
  }

  const raw = await env.ASESMEN_KV.get(`client:${clientId}`);
  const record = raw ? JSON.parse(raw) : defaultClientRecord(clientId);
  record.allowedSession = targetSession;
  record.updatedAt = new Date().toISOString();

  await env.ASESMEN_KV.put(`client:${clientId}`, JSON.stringify(record));
  return jsonResponse({ ok: true, record });
}
