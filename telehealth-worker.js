export function createTelehealthApi({ jsonResponse, readJson, authenticateCounselor, validClientId, appendClinicalAudit }) {
  const nowIso = () => new Date().toISOString();
  const text = (value, max = 4000) => String(value == null ? "" : value).trim().slice(0, max);
  const token = () => {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  };
  const hash = async value => {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  };
  const actorName = actor => text(actor && (actor.user || actor.username || actor.sub), 120) || "konselor";
  const fail = (message, status = 400) => jsonResponse({ ok: false, message }, status);
  const db = env => {
    if (!env.TELEHEALTH_DB) throw new Error("TELEHEALTH_DB binding unavailable");
    return env.TELEHEALTH_DB;
  };
  async function counselor(request, env) {
    return await authenticateCounselor(request, env);
  }
  async function readClient(env, clientId) {
    if (!env.ASESMEN_KV) return null;
    try {
      const raw = await env.ASESMEN_KV.get("client:" + clientId);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }
  async function clientContext(env, clientId) {
    let journals = [], assessments = [];
    try {
      const raw = await env.ASESMEN_KV.get("journal30:" + clientId);
      const store = raw ? JSON.parse(raw) : {};
      journals = Object.entries(store.entries || {}).map(([day, entry]) => ({
        day,
        date: text(entry && (entry.submitted_at || entry.updated_at || entry.created_at), 80),
        mood: text(entry && (entry.mood || entry.emotion || entry.feeling), 80) || "Jurnal",
        excerpt: text(entry && (entry.content || entry.text || entry.reflection || entry.note || entry.journal_text), 500)
      })).filter(x => x.date || x.excerpt).sort((a,b) => String(b.date).localeCompare(String(a.date))).slice(0,4);
    } catch (_) {}
    try {
      const page = await env.ASESMEN_KV.list({ prefix: "clinical-assessment:" + clientId + ":", limit: 20 });
      const rows = await Promise.all((page.keys || []).slice(0,20).map(async item => {
        try {
          const raw = await env.ASESMEN_KV.get(item.name);
          const record = raw ? JSON.parse(raw) : null;
          if (!record || record.status !== "completed") return null;
          const score = record.scoringResult || {};
          return {
            title: "Asesmen " + text(record.sessionKey || "klinis", 40).toUpperCase(),
            summary: text(score.summary || score.interpretation || "Hasil tersimpan; tinjau laporan asesmen di dashboard.", 240),
            scoreLabel: text(score.totalLabel || score.scoreLabel || "", 60)
          };
        } catch (_) { return null; }
      }));
      assessments = rows.filter(Boolean).slice(0,4);
    } catch (_) {}
    return { journals, assessments };
  }
  async function verifyJoinToken(env, sessionId, rawToken) {
    if (!/^[A-Za-z0-9_-]{12,100}$/.test(sessionId || "") || !/^[a-f0-9]{64}$/i.test(rawToken || "")) return null;
    const row = await db(env).prepare(
      "SELECT session_id AS sessionId, client_id AS clientId, client_name AS clientName, mode, status, join_token_hash AS joinTokenHash, join_expires_at AS joinExpiresAt FROM telehealth_sessions WHERE session_id = ?"
    ).bind(sessionId).first();
    if (!row || row.status !== "active" || !row.joinTokenHash || !row.joinExpiresAt || Date.now() > Date.parse(row.joinExpiresAt)) return null;
    if (await hash(rawToken) !== row.joinTokenHash) return null;
    return row;
  }
  async function issueInvite(env, sessionId, requestUrl) {
    const raw = token();
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    await db(env).prepare("UPDATE telehealth_sessions SET join_token_hash = ?, join_expires_at = ? WHERE session_id = ? AND status = 'active'")
      .bind(await hash(raw), expiresAt, sessionId).run();
    const url = new URL("/telehealth-session.html", requestUrl);
    url.searchParams.set("sessionId", sessionId);
    url.hash = "token=" + raw;
    return { joinUrl: url.toString(), expiresAt };
  }
  async function listSessions(request, env) {
    if (!await counselor(request, env)) return fail("Autentikasi konselor diperlukan.", 401);
    const result = await db(env).prepare(
      "SELECT session_id AS sessionId, client_id AS clientId, client_name AS clientName, mode, status, schedule_text AS scheduleText, created_at AS createdAt, ended_at AS endedAt FROM telehealth_sessions ORDER BY created_at DESC LIMIT 50"
    ).all();
    return jsonResponse({ ok: true, sessions: result.results || [] });
  }
  async function createSession(request, env) {
    const actor = await counselor(request, env);
    if (!actor) return fail("Autentikasi konselor diperlukan.", 401);
    const parsed = await readJson(request, 8192);
    if (parsed.error) return fail(parsed.error, 400);
    const body = parsed.body || {};
    const clientId = text(body.clientId, 80);
    if (!validClientId(clientId)) return fail("ID klien tidak valid.", 400);
    const client = await readClient(env, clientId);
    if (!client) return fail("Data klien tidak ditemukan pada database klien RuangTeduh.", 404);
    const mode = body.mode === "audio" ? "audio" : "video";
    const sessionId = "SES-" + crypto.randomUUID().replace(/-/g, "").toUpperCase();
    const createdAt = nowIso();
    const clientName = text(client.clientName || client.name || client.fullName, 160) || ("Klien " + clientId);
    const scheduleText = text(body.scheduleText, 160) || createdAt;
    const inviteToken = token();
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    await db(env).prepare(
      "INSERT INTO telehealth_sessions (session_id, client_id, client_name, mode, status, schedule_text, created_by, created_at, join_token_hash, join_expires_at) VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)"
    ).bind(sessionId, clientId, clientName, mode, scheduleText, actorName(actor), createdAt, await hash(inviteToken), expiresAt).run();
    if (appendClinicalAudit) await appendClinicalAudit(env, clientId, actor, "telehealth_session_created", [sessionId, mode]);
    const joinUrl = new URL("/telehealth-session.html", request.url);
    joinUrl.searchParams.set("sessionId", sessionId);
    joinUrl.hash = "token=" + inviteToken;
    return jsonResponse({ ok: true, session: { sessionId, clientId, clientName, mode, status: "active", scheduleText, createdAt }, joinUrl: joinUrl.toString(), joinExpiresAt: expiresAt }, 201);
  }
  async function rotateInvite(request, url, env) {
    const actor = await counselor(request, env);
    if (!actor) return fail("Autentikasi konselor diperlukan.", 401);
    const parsed = await readJson(request, 4096);
    if (parsed.error) return fail(parsed.error, 400);
    const sessionId = text((parsed.body || {}).sessionId, 100);
    const row = await db(env).prepare("SELECT client_id AS clientId FROM telehealth_sessions WHERE session_id = ? AND status = 'active'").bind(sessionId).first();
    if (!row) return fail("Sesi tidak ditemukan atau sudah berakhir.", 404);
    const invite = await issueInvite(env, sessionId, request.url);
    if (appendClinicalAudit) await appendClinicalAudit(env, row.clientId, actor, "telehealth_invite_rotated", [sessionId]);
    return jsonResponse({ ok: true, ...invite });
  }
  async function sessionDetail(request, url, env) {
    const actor = await counselor(request, env);
    if (!actor) return fail("Autentikasi konselor diperlukan.", 401);
    const sessionId = text(url.searchParams.get("sessionId"), 100);
    const clientId = text(url.searchParams.get("clientId"), 80);
    const row = await db(env).prepare(
      "SELECT session_id AS sessionId, client_id AS clientId, client_name AS clientName, mode, status, schedule_text AS scheduleText FROM telehealth_sessions WHERE session_id = ? AND client_id = ?"
    ).bind(sessionId, clientId).first();
    if (!row) return fail("Sesi tidak ditemukan.", 404);
    const context = await clientContext(env, clientId);
    return jsonResponse({ ok: true, ...row, roomReady: row.status === "active", ...context });
  }
  async function joinSession(request, env) {
    const parsed = await readJson(request, 8192);
    if (parsed.error) return fail(parsed.error, 400);
    const body = parsed.body || {};
    const row = await verifyJoinToken(env, text(body.sessionId, 100), text(body.token, 100));
    if (!row) return fail("Tautan sesi tidak valid, kedaluwarsa, atau sudah berakhir.", 401);
    return jsonResponse({ ok: true, sessionId: row.sessionId, clientId: row.clientId, clientName: row.clientName, mode: row.mode, status: row.status });
  }
  async function endSession(request, env) {
    const actor = await counselor(request, env);
    if (!actor) return fail("Autentikasi konselor diperlukan.", 401);
    const parsed = await readJson(request, 4096);
    if (parsed.error) return fail(parsed.error, 400);
    const sessionId = text((parsed.body || {}).sessionId, 100);
    const row = await db(env).prepare("SELECT client_id AS clientId FROM telehealth_sessions WHERE session_id = ?").bind(sessionId).first();
    if (!row) return fail("Sesi tidak ditemukan.", 404);
    const endedAt = nowIso();
    await db(env).prepare("UPDATE telehealth_sessions SET status = 'ended', ended_at = ?, join_token_hash = NULL, join_expires_at = NULL WHERE session_id = ? AND status = 'active'")
      .bind(endedAt, sessionId).run();
    if (appendClinicalAudit) await appendClinicalAudit(env, row.clientId, actor, "telehealth_session_ended", [sessionId]);
    return jsonResponse({ ok: true, endedAt });
  }
  async function signalAccess(request, env, sessionId, bodyToken) {
    const actor = await counselor(request, env);
    if (actor) return { role: "counselor", actor };
    const supplied = request.headers.get("X-Telehealth-Token") || bodyToken || "";
    const row = await verifyJoinToken(env, sessionId, supplied);
    return row ? { role: "client", actor: null } : null;
  }
  async function sendSignal(request, env) {
    const parsed = await readJson(request, 65536);
    if (parsed.error) return fail(parsed.error, 400);
    const body = parsed.body || {};
    const sessionId = text(body.sessionId, 100);
    const type = text(body.type, 20);
    if (!["offer","answer","candidate","bye"].includes(type)) return fail("Jenis sinyal WebRTC tidak valid.", 400);
    const access = await signalAccess(request, env, sessionId, body.token);
    if (!access) return fail("Akses ruang panggilan tidak valid.", 401);
    const session = await db(env).prepare("SELECT status FROM telehealth_sessions WHERE session_id = ?").bind(sessionId).first();
    if (!session || session.status !== "active") return fail("Sesi sudah berakhir.", 409);
    const payload = body.payload == null ? {} : body.payload;
    const payloadJson = JSON.stringify(payload);
    if (payloadJson.length > 50000) return fail("Data sinyal terlalu besar.", 413);
    const createdAt = nowIso();
    await db(env).prepare("INSERT INTO telehealth_signals (session_id, sender_role, signal_type, payload_json, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(sessionId, access.role, type, payloadJson, createdAt).run();
    return jsonResponse({ ok: true, createdAt });
  }
  async function getSignals(request, url, env) {
    const sessionId = text(url.searchParams.get("sessionId"), 100);
    const after = Math.max(0, Number(url.searchParams.get("after") || 0));
    const access = await signalAccess(request, env, sessionId, "");
    if (!access) return fail("Akses ruang panggilan tidak valid.", 401);
    const result = await db(env).prepare(
      "SELECT signal_id AS signalId, sender_role AS senderRole, signal_type AS type, payload_json AS payloadJson, created_at AS createdAt FROM telehealth_signals WHERE session_id = ? AND signal_id > ? AND sender_role != ? ORDER BY signal_id ASC LIMIT 50"
    ).bind(sessionId, after, access.role).all();
    const signals = (result.results || []).map(item => {
      let payload = {};
      try { payload = JSON.parse(item.payloadJson || "{}"); } catch (_) {}
      return { signalId: item.signalId, senderRole: item.senderRole, type: item.type, payload, createdAt: item.createdAt };
    });
    return jsonResponse({ ok: true, signals });
  }
  async function noteAccess(request, env, sessionId) {
    const actor = await counselor(request, env);
    if (!actor) return null;
    const session = await db(env).prepare("SELECT client_id AS clientId FROM telehealth_sessions WHERE session_id = ?").bind(sessionId).first();
    return session ? { actor, session } : null;
  }
  async function getNote(request, url, env) {
    const sessionId = text(url.searchParams.get("sessionId"), 100);
    const access = await noteAccess(request, env, sessionId);
    if (!access) return fail("Sesi konselor tidak valid atau tidak ditemukan.", 401);
    const row = await db(env).prepare(
      "SELECT session_id AS sessionId, client_id AS clientId, format, session_focus AS sessionFocus, tags_json AS tagsJson, mental_status AS mentalStatus, journal_assessment_ref AS journalAssessmentRef, interventions_used AS interventionsUsed, risk_status AS riskStatus, risk_notes AS riskNotes, follow_up_homework AS followUpHomework, locked, updated_at AS updatedAt, locked_at AS lockedAt, locked_by AS lockedBy FROM clinical_notes WHERE session_id = ?"
    ).bind(sessionId).first();
    if (!row) return jsonResponse(null);
    let tags = [];
    try { tags = JSON.parse(row.tagsJson || "[]"); } catch (_) {}
    return jsonResponse({ ...row, tags, locked: row.locked === 1 });
  }
  async function saveNote(request, env, lock) {
    const parsed = await readJson(request, 32768);
    if (parsed.error) return fail(parsed.error, 400);
    const p = parsed.body || {};
    const sessionId = text(p.sessionId, 100);
    const access = await noteAccess(request, env, sessionId);
    if (!access) return fail("Sesi konselor tidak valid atau tidak ditemukan.", 401);
    const session = await db(env).prepare("SELECT client_id AS clientId FROM telehealth_sessions WHERE session_id = ?").bind(sessionId).first();
    const clientId = session.clientId;
    if (p.clientId && text(p.clientId, 80) !== clientId) return fail("ID klien tidak sesuai dengan sesi.", 409);
    const format = ["quick","soap","dap"].includes(p.format) ? p.format : "quick";
    const riskStatus = ["low","moderate","high"].includes(p.riskStatus) ? p.riskStatus : "low";
    const tags = Array.isArray(p.tags) ? p.tags.filter(x => typeof x === "string").map(x => text(x, 40)).slice(0,20) : [];
    const now = nowIso();
    const locked = lock ? 1 : 0;
    const sql = `INSERT INTO clinical_notes (session_id, client_id, format, session_focus, tags_json, mental_status, journal_assessment_ref, interventions_used, risk_status, risk_notes, follow_up_homework, created_by, locked, updated_at, locked_at, locked_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id) DO UPDATE SET
        format=excluded.format, session_focus=excluded.session_focus, tags_json=excluded.tags_json,
        mental_status=excluded.mental_status, journal_assessment_ref=excluded.journal_assessment_ref,
        interventions_used=excluded.interventions_used, risk_status=excluded.risk_status,
        risk_notes=excluded.risk_notes, follow_up_homework=excluded.follow_up_homework,
        locked=excluded.locked, updated_at=excluded.updated_at, locked_at=excluded.locked_at, locked_by=excluded.locked_by
      WHERE clinical_notes.locked = 0`;
    const result = await db(env).prepare(sql).bind(
      sessionId, clientId, format, text(p.sessionFocus), JSON.stringify(tags), text(p.mentalStatus),
      text(p.journalAssessmentRef), text(p.interventionsUsed), riskStatus, text(p.riskNotes),
      text(p.followUpHomework), actorName(access.actor), locked, now, lock ? now : null, lock ? actorName(access.actor) : null
    ).run();
    if (result.meta && result.meta.changes === 0) return fail("Catatan sudah dikunci dan tidak dapat diubah.", 409);
    if (lock && appendClinicalAudit) await appendClinicalAudit(env, clientId, access.actor, "telehealth_clinical_note_locked", [sessionId, riskStatus]);
    return jsonResponse({ ok: true, locked: Boolean(lock), updatedAt: now, lockedAt: lock ? now : null });
  }
  return {
    async handle(request, url, env) {
      const path = url.pathname, method = request.method;
      try {
        if (path === "/api/telehealth/sessions" && method === "GET") return await listSessions(request, env);
        if (path === "/api/telehealth/create" && method === "POST") return await createSession(request, env);
        if (path === "/api/telehealth/invite" && method === "POST") return await rotateInvite(request, url, env);
        if (path === "/api/telehealth/session" && method === "GET") return await sessionDetail(request, url, env);
        if (path === "/api/telehealth/join" && method === "POST") return await joinSession(request, env);
        if (path === "/api/telehealth/end" && method === "POST") return await endSession(request, env);
        if (path === "/api/telehealth/signals" && method === "GET") return await getSignals(request, url, env);
        if (path === "/api/telehealth/signal" && method === "POST") return await sendSignal(request, env);
        if (path === "/api/notes" && method === "GET") return await getNote(request, url, env);
        if (path === "/api/notes/draft" && method === "POST") return await saveNote(request, env, false);
        if (path === "/api/notes/lock" && method === "POST") return await saveNote(request, env, true);
        return null;
      } catch (error) {
        console.error("telehealth API failure", String(error && error.message || error));
        return fail("Layanan Telehealth belum dapat memproses permintaan.", 500);
      }
    }
  };
}
