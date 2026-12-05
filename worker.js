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
  const data = new TextEncoder().encode(JSON.stringify(payloadObj));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret || "dev-secret-change-me"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, data);
  const b64Payload = btoa(String.fromCharCode(...data));
  const b64Sig = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return `${b64Payload}.${b64Sig}`;
}

async function verifyToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [b64Payload, b64Sig] = token.split(".");
  const rawPayload = Uint8Array.from(atob(b64Payload), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret || "dev-secret-change-me"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const sigBytes = Uint8Array.from(atob(b64Sig), (c) => c.charCodeAt(0));
  const valid = await crypto.subtle.verify("HMAC", key, sigBytes, rawPayload);
  if (!valid) return null;
  const parsed = JSON.parse(new TextDecoder().decode(rawPayload));
  if (parsed.exp && Date.now() > parsed.exp) return null;
  return parsed;
}

async function handleLogin(request, env) {
  const body = await request.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  const password = String(body.password || "");
  const pin = String(body.pin || "").trim();

  const expectedUser = String(env.COUNSELOR_USERNAME || "Dhery.Finanda").trim();
  const expectedPass = String(env.COUNSELOR_PASSWORD || "anakayaM11!");
  const expectedPin = String(env.COUNSELOR_PIN || "1611").trim();

  if (
    username.toLowerCase() !== expectedUser.toLowerCase() ||
    password !== expectedPass ||
    pin !== expectedPin
  ) {
    return jsonResponse({ ok: false, message: "User, password, atau PIN konselor tidak valid." }, 401);
  }

  const token = await createToken(
    { role: "counselor", user: expectedUser, exp: Date.now() + 1000 * 60 * 60 * 12 },
    env.TOKEN_SECRET
  );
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
