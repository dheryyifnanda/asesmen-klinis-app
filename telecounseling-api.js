const SESSION_COOKIE = "tc_session";
const SESSION_TTL_SECONDS = 12 * 60 * 60;
const PBKDF2_ITERATIONS = 600000;
const SESSION_SCOPES = ["openid", "email", "profile", "https://www.googleapis.com/auth/calendar.events"];

export function createTelecounselingApi({ authorizeClientRequest, validClientId }) {
  const json = (data, status = 200, extraHeaders = {}) => {
    const headers = new Headers({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      "Pragma": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...extraHeaders
    });
    return new Response(JSON.stringify(data), { status, headers });
  };
  const nowIso = () => new Date().toISOString();
  const randomBytes = (length = 32) => {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return bytes;
  };
  const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const decodeB64u = value => Uint8Array.from(atob(String(value).replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - String(value).length % 4) % 4)), c => c.charCodeAt(0));
  const token = (length = 32) => b64u(randomBytes(length));
  const sha256 = async value => {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
    return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, "0")).join("");
  };
  const safeEqual = (a, b) => {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  };
  const cleanEmail = value => String(value || "").trim().toLowerCase().slice(0, 254);
  const validEmail = value => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const cleanName = value => String(value || "").normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g, "").trim().replace(/\s+/g, " ").slice(0, 120);
  const parseCookies = request => Object.fromEntries((request.headers.get("Cookie") || "").split(";").map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.indexOf("=");
    return i < 0 ? [x, ""] : [x.slice(0, i), x.slice(i + 1)];
  }));
  const cookieHeader = value => `${SESSION_COOKIE}=${value}; Max-Age=${SESSION_TTL_SECONDS}; Path=/; Secure; HttpOnly; SameSite=Strict`;
  const expiredCookie = () => `${SESSION_COOKIE}=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Strict`;
  const isSameOrigin = request => {
    const origin = request.headers.get("Origin");
    if (!origin) return true;
    try { return new URL(origin).origin === new URL(request.url).origin; } catch (_) { return false; }
  };
  async function readBody(request, maximum = 65536) {
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > maximum) return { error: "Ukuran permintaan terlalu besar." };
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).length > maximum) return { error: "Ukuran permintaan terlalu besar." };
      return { body: raw ? JSON.parse(raw) : {} };
    } catch (_) { return { error: "Format JSON tidak valid." }; }
  }
  async function passwordHash(password, saltValue) {
    const salt = saltValue ? decodeB64u(saltValue) : randomBytes(16);
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, material, 256);
    return { salt: b64u(salt), hash: b64u(new Uint8Array(bits)) };
  }
  async function verifyPassword(password, salt, expected) {
    const derived = await passwordHash(password, salt);
    return safeEqual(derived.hash, expected);
  }
  function passwordValid(value) {
    return typeof value === "string" && value.length >= 12 && value.length <= 256 && !/[\u0000-\u001f]/.test(value);
  }
  async function audit(db, actorId, clientId, eventCode, targetType, targetId, meta = {}) {
    await db.prepare(`INSERT INTO tc_audit_logs
      (audit_id,actor_user_id,client_id,event_code,target_type,target_id,metadata_json,occurred_at)
      VALUES (?,?,?,?,?,?,?,?)`)
      .bind(token(18), actorId || null, clientId || null, eventCode, targetType, targetId || null, JSON.stringify(meta), nowIso()).run();
  }
  async function createSession(db, userId, request) {
    const raw = token(32);
    const now = Date.now();
    await db.prepare(`INSERT INTO tc_auth_sessions
      (session_id_hash,user_id,created_at,expires_at,last_seen_at, user_agent_hash)
      VALUES (?,?,?,?,?,?)`)
      .bind(await sha256(raw), userId, new Date(now).toISOString(), new Date(now + SESSION_TTL_SECONDS * 1000).toISOString(),
        new Date(now).toISOString(), await sha256(request.headers.get("User-Agent") || "")).run();
    return raw;
  }
  async function currentUser(request, db) {
    const raw = parseCookies(request)[SESSION_COOKIE] || "";
    if (!raw || raw.length < 40 || raw.length > 100) return null;
    const sessionHash = await sha256(raw);
    const row = await db.prepare(`SELECT u.user_id,u.email,u.display_name,u.account_status,s.expires_at
      FROM tc_auth_sessions s JOIN tc_users u ON u.user_id=s.user_id
      WHERE s.session_id_hash=? AND s.revoked_at IS NULL AND s.expires_at>?`)
      .bind(sessionHash, nowIso()).first();
    if (!row || row.account_status !== "active") return null;
    const roleRows = await db.prepare("SELECT role_code FROM tc_user_roles WHERE user_id=?")
      .bind(row.user_id).all();
    return { userId: row.user_id, email: row.email, displayName: row.display_name,
      roles: (roleRows.results || []).map(x => x.role_code) };
  }
  const hasRole = (user, role) => Boolean(user && user.roles.includes(role));
  async function requireUser(request, db) {
    const user = await currentUser(request, db);
    return user ? { user } : { response: json({ ok: false, message: "Sesi Telekonseling tidak valid atau telah berakhir." }, 401) };
  }
  function base64Bytes(value) {
    const normalized = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
    return Uint8Array.from(atob(normalized + "=".repeat((4 - normalized.length % 4) % 4)), c => c.charCodeAt(0));
  }
  async function encryptionKey(env) {
    if (!env.TC_ENCRYPTION_KEY) throw new Error("TC_ENCRYPTION_KEY_NOT_CONFIGURED");
    const bytes = base64Bytes(env.TC_ENCRYPTION_KEY);
    if (bytes.length !== 32) throw new Error("TC_ENCRYPTION_KEY_MUST_BE_32_BYTES");
    return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  async function encryptText(value, env) {
    const key = await encryptionKey(env);
    const iv = randomBytes(12);
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(value));
    return b64u(new Uint8Array([...iv, ...new Uint8Array(ciphertext)]));
  }
  async function decryptText(value, env) {
    const key = await encryptionKey(env);
    const packed = decodeB64u(value);
    if (packed.length < 29) throw new Error("INVALID_CIPHERTEXT");
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: packed.slice(0, 12) }, key, packed.slice(12));
    return new TextDecoder().decode(plain);
  }
  function idValid(value) {
    return typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value);
  }
  function localParts(iso, timezone) {
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime())) return null;
    const p = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone, weekday: "short", hour: "2-digit", minute: "2-digit",
      year: "numeric", month: "2-digit", day: "2-digit", hourCycle: "h23"
    }).formatToParts(date);
    const get = type => p.find(x => x.type === type)?.value || "";
    const weekdays = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { weekday: weekdays[get("weekday")], time: get("hour") + ":" + get("minute"),
      date: get("year") + "-" + get("month") + "-" + get("day") };
  }
  function addMinutes(time, minutes) {
    const [h, m] = time.split(":").map(Number);
    const total = h * 60 + m + minutes;
    return String(Math.floor(total / 60) % 24).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
  }
  function validSlotString(value) { return typeof value === "string" && /^\d{2}:\d{2}$/.test(value) && Number(value.slice(0, 2)) < 24 && Number(value.slice(3)) < 60; }
  function getPathId(path, prefix, suffix = "") {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("^" + escaped + "/([^/]+)" + suffix + "$");
    const m = path.match(re);
    return m ? decodeURIComponent(m[1]) : "";
  }

  async function adminBootstrap(request, db, env) {
    const parsed = await readBody(request, 8192);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const body = parsed.body || {};
    const email = cleanEmail(body.email);
    const name = cleanName(body.displayName);
    const password = body.password;
    const rawToken = String(body.token || "");
    if (!env.TC_ADMIN_EMAIL || !env.TC_ADMIN_BOOTSTRAP_TOKEN_HASH) {
      return json({ ok: false, message: "Bootstrap administrator belum dikonfigurasi pada Worker Secrets." }, 503);
    }
    if (!validEmail(email) || email !== cleanEmail(env.TC_ADMIN_EMAIL) || !safeEqual(await sha256(rawToken), String(env.TC_ADMIN_BOOTSTRAP_TOKEN_HASH))) {
      return json({ ok: false, message: "Verifikasi bootstrap administrator tidak valid." }, 401);
    }
    if (name.length < 3 || !passwordValid(password)) {
      return json({ ok: false, message: "Nama wajib diisi dan kata sandi minimal 12 karakter." }, 400);
    }
    const userId = token(18);
    const hashed = await passwordHash(password);
    const now = nowIso();
    let result;
    try {
      result = await db.batch([
        db.prepare(`INSERT INTO tc_users(user_id,email,display_name,account_status,created_at,updated_at)
          SELECT ?,?,?, 'active',?,? WHERE NOT EXISTS (SELECT 1 FROM tc_bootstrap_state WHERE singleton_id=1)`)
          .bind(userId, email, name, now, now),
        db.prepare(`INSERT INTO tc_user_roles(user_id,role_code,granted_by,granted_at)
          SELECT ?, 'system_admin', ?, ? WHERE EXISTS (SELECT 1 FROM tc_users WHERE user_id=?)`)
          .bind(userId, userId, now, userId),
        db.prepare(`INSERT INTO tc_user_credentials(user_id,password_hash,password_salt,password_algorithm,iterations,changed_at)
          SELECT ?,?,?,'PBKDF2-HMAC-SHA256',?,? WHERE EXISTS (SELECT 1 FROM tc_users WHERE user_id=?)`)
          .bind(userId, hashed.hash, hashed.salt, PBKDF2_ITERATIONS, now, userId),
        db.prepare(`INSERT INTO tc_bootstrap_state(singleton_id,admin_user_id,verified_email,token_fingerprint,completed_at)
          SELECT 1,?,?,?,? WHERE EXISTS (SELECT 1 FROM tc_user_roles WHERE user_id=? AND role_code='system_admin')`)
          .bind(userId, email, await sha256(rawToken), now, userId)
      ]);
    } catch (_) { return json({ ok: false, message: "Bootstrap sudah digunakan atau data akun tidak dapat dibuat." }, 409); }
    if (!result?.[0]?.meta?.changes) return json({ ok: false, message: "Bootstrap administrator sudah pernah digunakan." }, 409);
    await audit(db, userId, null, "administrator_bootstrapped", "user", userId, { role: "system_admin" });
    const session = await createSession(db, userId, request);
    return json({ ok: true, user: { email, displayName: name, roles: ["system_admin"] } }, 201, { "Set-Cookie": cookieHeader(session) });
  }

  async function login(request, db) {
    const parsed = await readBody(request, 8192);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const email = cleanEmail(parsed.body?.email);
    const password = String(parsed.body?.password || "");
    if (!validEmail(email) || password.length > 256) return json({ ok: false, message: "Email atau kata sandi tidak valid." }, 400);
    const ipHash = await sha256(request.headers.get("CF-Connecting-IP") || "unknown");
    const identityHash = await sha256(email + ":" + ipHash);
    const current = await db.prepare("SELECT failed_attempts,locked_until,window_started_at FROM tc_login_attempts WHERE identity_hash=?")
      .bind(identityHash).first();
    if (current?.locked_until && current.locked_until > nowIso()) return json({ ok: false, message: "Terlalu banyak percobaan login. Coba kembali setelah 15 menit." }, 429);
    const user = await db.prepare(`SELECT u.user_id,u.email,u.display_name,u.account_status,c.password_hash,c.password_salt,c.iterations,c.password_algorithm
      FROM tc_users u JOIN tc_user_credentials c ON c.user_id=u.user_id WHERE lower(u.email)=?`).bind(email).first();
    const ok = Boolean(user && user.account_status === "active" && user.password_algorithm === "PBKDF2-HMAC-SHA256" &&
      Number(user.iterations) >= PBKDF2_ITERATIONS && await verifyPassword(password, user.password_salt, user.password_hash));
    if (!ok) {
      const attempts = current && current.window_started_at > new Date(Date.now() - 15 * 60 * 1000).toISOString()
        ? Number(current.failed_attempts || 0) + 1 : 1;
      const locked = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
      await db.prepare(`INSERT INTO tc_login_attempts(identity_hash,failed_attempts,window_started_at,locked_until,updated_at)
        VALUES(?,?,?,?,?) ON CONFLICT(identity_hash) DO UPDATE SET
        failed_attempts=excluded.failed_attempts,window_started_at=excluded.window_started_at,
        locked_until=excluded.locked_until,updated_at=excluded.updated_at`)
        .bind(identityHash, attempts, attempts === 1 ? nowIso() : current.window_started_at, locked, nowIso()).run();
      return json({ ok: false, message: "Email atau kata sandi tidak sesuai." }, 401);
    }
    await db.prepare("DELETE FROM tc_login_attempts WHERE identity_hash=?").bind(identityHash).run();
    const raw = await createSession(db, user.user_id, request);
    await db.prepare("UPDATE tc_users SET updated_at=? WHERE user_id=?").bind(nowIso(), user.user_id).run();
    const sessionUser = await currentUser(new Request(request.url, { headers: { Cookie: cookieHeader(raw) } }), db);
    await audit(db, user.user_id, null, "login_success", "user", user.user_id);
    return json({ ok: true, user: sessionUser }, 200, { "Set-Cookie": cookieHeader(raw) });
  }

  async function createInvitation(request, db, user, url) {
    const parsed = await readBody(request, 8192);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const email = cleanEmail(parsed.body?.email);
    if (!validEmail(email)) return json({ ok: false, message: "Alamat email konselor tidak valid." }, 400);
    const existing = await db.prepare("SELECT user_id FROM tc_users WHERE lower(email)=?").bind(email).first();
    if (existing) return json({ ok: false, message: "Email tersebut sudah memiliki akun Telekonseling." }, 409);
    const raw = token(32);
    const invitationId = token(18);
    const now = new Date();
    const expiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    await db.prepare(`INSERT INTO tc_invitations(invitation_id,email,intended_role,token_hash,invited_by,created_at,expires_at)
      VALUES(?,?,'counselor',?,?,?,?)`)
      .bind(invitationId, email, await sha256(raw), user.userId, now.toISOString(), expiry.toISOString()).run();
    await audit(db, user.userId, null, "counselor_invitation_created", "invitation", invitationId, { role: "counselor" });
    return json({ ok: true, invitationId, email, expiresAt: expiry.toISOString(),
      invitationUrl: new URL("/telecounseling.html?invite=" + encodeURIComponent(raw), url.origin).toString() }, 201);
  }

  async function acceptInvitation(request, db) {
    const parsed = await readBody(request, 8192);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const body = parsed.body || {};
    const raw = String(body.token || "");
    const name = cleanName(body.displayName);
    const password = body.password;
    if (raw.length < 40 || raw.length > 100 || name.length < 3 || !passwordValid(password)) {
      return json({ ok: false, message: "Tautan undangan, nama, atau kata sandi tidak valid." }, 400);
    }
    const invite = await db.prepare(`SELECT invitation_id,email,intended_role,invited_by,expires_at
      FROM tc_invitations WHERE token_hash=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?`)
      .bind(await sha256(raw), nowIso()).first();
    if (!invite || invite.intended_role !== "counselor") return json({ ok: false, message: "Undangan tidak ditemukan, telah digunakan, atau kedaluwarsa." }, 404);
    const userId = token(18);
    const hashed = await passwordHash(password);
    const now = nowIso();
    let batchResult;
    try {
      batchResult = await db.batch([
        db.prepare(`INSERT INTO tc_users(user_id,email,display_name,account_status,created_at,updated_at)
          SELECT ?,?,?, 'active',?,? WHERE EXISTS (
            SELECT 1 FROM tc_invitations WHERE invitation_id=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?
          )`).bind(userId, invite.email, name, now, now, invite.invitation_id, now),
        db.prepare(`INSERT INTO tc_invitation_acceptances(invitation_id,user_id,accepted_at)
          SELECT invitation_id,?,? FROM tc_invitations
          WHERE invitation_id=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?`)
          .bind(userId, now, invite.invitation_id, now),
        db.prepare(`INSERT INTO tc_user_roles(user_id,role_code,granted_by,granted_at)
          SELECT ?,'counselor',?,? WHERE EXISTS (
            SELECT 1 FROM tc_invitation_acceptances WHERE invitation_id=? AND user_id=?
          )`).bind(userId, invite.invited_by, now, invite.invitation_id, userId),
        db.prepare(`INSERT INTO tc_user_credentials(user_id,password_hash,password_salt,password_algorithm,iterations,changed_at)
          SELECT ?,?,?,'PBKDF2-HMAC-SHA256',?,? WHERE EXISTS (
            SELECT 1 FROM tc_invitation_acceptances WHERE invitation_id=? AND user_id=?
          )`).bind(userId, hashed.hash, hashed.salt, PBKDF2_ITERATIONS, now, invite.invitation_id, userId),
        db.prepare(`INSERT INTO tc_counselor_profiles(user_id,timezone,profile_updated_at)
          SELECT ?,'Asia/Jakarta',? WHERE EXISTS (
            SELECT 1 FROM tc_invitation_acceptances WHERE invitation_id=? AND user_id=?
          )`).bind(userId, now, invite.invitation_id, userId),
        db.prepare(`UPDATE tc_invitations SET accepted_at=?
          WHERE invitation_id=? AND accepted_at IS NULL AND EXISTS (
            SELECT 1 FROM tc_invitation_acceptances WHERE invitation_id=? AND user_id=?
          )`).bind(now, invite.invitation_id, invite.invitation_id, userId)
      ]);
    } catch (_) { return json({ ok: false, message: "Undangan tidak dapat digunakan atau akun sudah terdaftar." }, 409); }
    if (!batchResult?.[0]?.meta?.changes) return json({ ok: false, message: "Undangan sudah digunakan atau kedaluwarsa." }, 409);
    await audit(db, userId, null, "counselor_invitation_accepted", "invitation", invite.invitation_id);
    const session = await createSession(db, userId, request);
    return json({ ok: true, user: { userId, email: invite.email, displayName: name, roles: ["counselor"] } }, 201, { "Set-Cookie": cookieHeader(session) });
  }


  async function counselorProfile(request, db, user, method) {
    if (!hasRole(user, "counselor")) return json({ ok: false, message: "Akun konselor diperlukan." }, 403);
    if (method === "GET") {
      const row = await db.prepare(`SELECT professional_title,profession,timezone,profile_updated_at
        FROM tc_counselor_profiles WHERE user_id=?`).bind(user.userId).first();
      return json({ ok: true, profile: row || { professional_title: null, profession: null, timezone: "Asia/Jakarta" } });
    }
    const parsed = await readBody(request, 8192);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const body = parsed.body || {};
    const title = cleanName(body.professionalTitle).slice(0,100);
    const profession = cleanName(body.profession).slice(0,100);
    const timezone = String(body.timezone || "Asia/Jakarta");
    if (title.length > 100 || profession.length > 100 ||
        !["Asia/Jakarta","Asia/Makassar","Asia/Jayapura"].includes(timezone)) {
      return json({ ok: false, message: "Gelar, profesi, atau zona waktu profil tidak valid." }, 400);
    }
    const now = nowIso();
    await db.prepare(`INSERT INTO tc_counselor_profiles(user_id,professional_title,profession,timezone,profile_updated_at)
      VALUES(?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET professional_title=excluded.professional_title,
      profession=excluded.profession,timezone=excluded.timezone,profile_updated_at=excluded.profile_updated_at`)
      .bind(user.userId, title || null, profession || null, timezone, now).run();
    await audit(db, user.userId, null, "telecounseling_profile_updated", "counselor_profile", user.userId);
    return json({ ok: true, profile: { professional_title: title || null, profession: profession || null, timezone, profile_updated_at: now } });
  }

  async function adminOverview(db) {
    const [users, assignments, pending, integration] = await Promise.all([
      db.prepare("SELECT count(*) AS count FROM tc_users WHERE account_status='active' AND user_id IN (SELECT user_id FROM tc_user_roles WHERE role_code='counselor')").first(),
      db.prepare("SELECT count(*) AS count FROM tc_client_assignments WHERE assignment_status='active'").first(),
      db.prepare("SELECT count(*) AS count FROM tc_bookings WHERE booking_status IN ('requested','reschedule_requested','meet_pending','meet_failed')").first(),
      db.prepare("SELECT google_account_email,connection_status,last_verified_at FROM tc_google_central_integration WHERE integration_key='central'").first()
    ]);
    return { counselors: Number(users?.count || 0), activeAssignments: Number(assignments?.count || 0),
      pendingBookings: Number(pending?.count || 0), google: integration || { google_account_email: null, connection_status: "not_connected" } };
  }

  async function setAssignment(request, db, user) {
    const parsed = await readBody(request, 8192);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const clientId = String(parsed.body?.clientId || "").trim();
    const counselorId = String(parsed.body?.counselorUserId || "").trim();
    if (!validClientId(clientId) || !idValid(counselorId)) return json({ ok: false, message: "ID klien atau konselor tidak valid." }, 400);
    const counselor = await db.prepare(`SELECT u.user_id FROM tc_users u JOIN tc_user_roles r ON r.user_id=u.user_id
      WHERE u.user_id=? AND u.account_status='active' AND r.role_code='counselor'`).bind(counselorId).first();
    if (!counselor) return json({ ok: false, message: "Konselor tidak aktif atau tidak memiliki peran konselor." }, 404);
    const now = nowIso();
    const assignmentId = token(18);
    try {
      await db.batch([
        db.prepare("INSERT INTO tc_client_links(client_id,linked_at,link_status) VALUES(?,?,'active') ON CONFLICT(client_id) DO UPDATE SET link_status='active'")
          .bind(clientId, now),
        db.prepare(`UPDATE tc_client_assignments SET assignment_status='ended',ended_at=?
          WHERE client_id=? AND assignment_status='active'`).bind(now, clientId),
        db.prepare(`INSERT INTO tc_client_assignments(assignment_id,client_id,counselor_user_id,assigned_by,assigned_at)
          VALUES(?,?,?,?,?)`).bind(assignmentId, clientId, counselorId, user.userId, now)
      ]);
    } catch (_) { return json({ ok: false, message: "Penetapan konselor gagal. Periksa status akun dan penugasan yang sedang aktif." }, 409); }
    await audit(db, user.userId, clientId, "primary_counselor_assigned", "assignment", assignmentId, { counselorUserId: counselorId });
    return json({ ok: true, assignmentId, clientId, counselorUserId: counselorId });
  }

  async function saveAvailability(request, db, user) {
    const parsed = await readBody(request, 16384);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const slots = parsed.body?.slots;
    if (!Array.isArray(slots) || slots.length < 1 || slots.length > 28) return json({ ok: false, message: "Atur minimal satu dan maksimal 28 jadwal mingguan." }, 400);
    const clean = [];
    for (const s of slots) {
      const weekday = Number(s.weekday);
      const start = String(s.startLocalTime || "");
      const end = String(s.endLocalTime || "");
      const timezone = String(s.timezone || "Asia/Jakarta");
      const effectiveFrom = String(s.effectiveFrom || nowIso().slice(0, 10));
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || !validSlotString(start) || !validSlotString(end) ||
          start >= end || !["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"].includes(timezone) || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) {
        return json({ ok: false, message: "Salah satu jadwal memiliki hari, jam, zona waktu, atau tanggal aktif yang tidak valid." }, 400);
      }
      clean.push({ weekday, start, end, timezone, effectiveFrom });
    }
    const timezoneSet = new Set(clean.map(x => x.timezone));
    if (timezoneSet.size !== 1) return json({ ok: false, message: "Gunakan satu zona waktu konsisten untuk seluruh jadwal praktik konselor." }, 400);
    for (let i = 0; i < clean.length; i++) for (let j = i + 1; j < clean.length; j++) {
      const a = clean[i], b = clean[j];
      if (a.weekday === b.weekday && a.start < b.end && b.start < a.end) {
        return json({ ok: false, message: "Jadwal pada hari yang sama tidak boleh saling tumpang tindih." }, 400);
      }
    }
    const now = nowIso();
    const timezone = clean[0].timezone;
    const statements = [
      db.prepare("UPDATE tc_counselor_availability SET is_active=0 WHERE counselor_user_id=?").bind(user.userId),
      db.prepare(`INSERT INTO tc_counselor_profiles(user_id,timezone,profile_updated_at)
        VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET timezone=excluded.timezone,profile_updated_at=excluded.profile_updated_at`)
        .bind(user.userId, timezone, now)
    ];
    for (const s of clean) statements.push(db.prepare(`INSERT INTO tc_counselor_availability
      (availability_id,counselor_user_id,weekday,start_local_time,end_local_time,timezone,effective_from,is_active)
      VALUES(?,?,?,?,?,?,?,1)`).bind(token(18), user.userId, s.weekday, s.start, s.end, s.timezone, s.effectiveFrom));
    try { await db.batch(statements); }
    catch (_) { return json({ ok: false, message: "Jadwal tidak berhasil disimpan." }, 409); }
    await audit(db, user.userId, null, "counselor_availability_updated", "availability", user.userId, { slots: clean.length });
    return json({ ok: true, slots: clean.length, updatedAt: now });
  }

  async function clientAuth(request, env, clientId) {
    if (!validClientId(clientId)) return false;
    try { return (await authorizeClientRequest(request, clientId, env, true)) === "client"; }
    catch (_) { return false; }
  }
  async function clientAvailability(request, url, db, env) {
    const clientId = String(url.searchParams.get("clientId") || "");
    if (!await clientAuth(request, env, clientId)) return json({ ok: false, message: "Tautan klien belum terverifikasi pada perangkat ini." }, 401);
    const assignment = await db.prepare(`SELECT a.assignment_id,a.counselor_user_id,u.display_name,p.timezone
      FROM tc_client_assignments a JOIN tc_users u ON u.user_id=a.counselor_user_id
      LEFT JOIN tc_counselor_profiles p ON p.user_id=u.user_id
      WHERE a.client_id=? AND a.assignment_status='active' AND u.account_status='active'`).bind(clientId).first();
    if (!assignment) return json({ ok: false, message: "Klien belum memiliki konselor utama yang aktif." }, 404);
    const slots = await db.prepare(`SELECT weekday,start_local_time,end_local_time,timezone,effective_from,effective_until
      FROM tc_counselor_availability WHERE counselor_user_id=? AND is_active=1 ORDER BY weekday,start_local_time`)
      .bind(assignment.counselor_user_id).all();
    return json({ ok: true, clientId, counselor: assignment.display_name,
      timezone: assignment.timezone || "Asia/Jakarta", slots: slots.results || [] });
  }

  async function clientBookings(request, url, db, env) {
    const clientId = String(url.searchParams.get("clientId") || "");
    if (!await clientAuth(request, env, clientId)) return json({ ok: false, message: "Tautan klien belum terverifikasi pada perangkat ini." }, 401);
    const rows = await db.prepare(`SELECT b.booking_id,b.requested_start_utc,b.requested_end_utc,b.timezone,b.consultation_type,b.booking_status,
      s.session_id,s.meet_provisioning_status,s.meet_url_ciphertext,s.meet_url_key_version
      FROM tc_bookings b LEFT JOIN tc_sessions s ON s.booking_id=b.booking_id
      JOIN tc_client_assignments a ON a.client_id=b.client_id AND a.counselor_user_id=b.counselor_user_id
      WHERE b.client_id=? AND a.assignment_status='active'
      ORDER BY b.requested_start_utc DESC LIMIT 25`).bind(clientId).all();
    const results = [];
    for (const row of rows.results || []) {
      if (row.meet_provisioning_status === "pending" && row.session_id) {
        try {
          const pending = await db.prepare("SELECT * FROM tc_sessions WHERE session_id=?").bind(row.session_id).first();
          if (pending && await completePendingMeet(db, env, pending)) {
            row.meet_provisioning_status = "success";
            row.booking_status = "confirmed";
            const refreshed = await db.prepare("SELECT meet_url_ciphertext,meet_url_key_version FROM tc_sessions WHERE session_id=?").bind(row.session_id).first();
            row.meet_url_ciphertext = refreshed?.meet_url_ciphertext || null;
            row.meet_url_key_version = refreshed?.meet_url_key_version || null;
          }
        } catch (_) {}
      }
      let meetUrl = null;
      if (row.meet_url_ciphertext && row.meet_provisioning_status === "success") {
        try { meetUrl = await decryptText(row.meet_url_ciphertext, env); } catch (_) {}
      }
      results.push({ bookingId: row.booking_id, start: row.requested_start_utc, end: row.requested_end_utc,
        timezone: row.timezone, consultationType: row.consultation_type, status: row.booking_status,
        sessionId: row.session_id || null, meetStatus: row.meet_provisioning_status || null, meetUrl });
    }
    return json({ ok: true, bookings: results });
  }


  async function clientConsent(request, url, db, env) {
    const clientId = String(url.searchParams.get("clientId") || "");
    if (!await clientAuth(request, env, clientId)) return json({ ok: false, message: "Tautan klien belum terverifikasi pada perangkat ini." }, 401);
    const rows = await db.prepare(`SELECT consent_type,policy_version,consent_status,recorded_at,withdrawn_at
      FROM tc_consents WHERE client_id=? AND consent_type='telecounseling'`).bind(clientId).all();
    const current = (rows.results || []).filter(x => x.policy_version === "telecounseling-informed-consent-v1")
      .sort((a,b) => String(b.recorded_at).localeCompare(String(a.recorded_at)))[0] || null;
    return json({ ok: true, clientId, consent: current, policyVersion: "telecounseling-informed-consent-v1" });
  }

  async function saveClientConsent(request, db, env) {
    const parsed = await readBody(request, 8192);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const body = parsed.body || {};
    const clientId = String(body.clientId || "");
    if (!await clientAuth(request, env, clientId)) return json({ ok: false, message: "Tautan klien belum terverifikasi pada perangkat ini." }, 401);
    if (body.policyVersion !== "telecounseling-informed-consent-v1" ||
        !["granted","withdrawn"].includes(body.status)) {
      return json({ ok: false, message: "Versi atau status persetujuan tidak valid." }, 400);
    }
    const now = nowIso();
    const consentId = token(18);
    await db.prepare(`INSERT INTO tc_consents(consent_id,client_id,consent_type,policy_version,consent_status,recorded_at,withdrawn_at)
      VALUES(?,?,'telecounseling',?,?,?,?)`)
      .bind(consentId, clientId, body.policyVersion, body.status, now, body.status === "withdrawn" ? now : null).run();
    await audit(db, null, clientId, body.status === "granted" ? "telecounseling_consent_granted" : "telecounseling_consent_withdrawn",
      "consent", consentId, { policyVersion: body.policyVersion });
    return json({ ok: true, status: body.status, recordedAt: now, policyVersion: body.policyVersion }, 201);
  }

  async function createBooking(request, db, env) {
    const parsed = await readBody(request, 8192);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const body = parsed.body || {};
    const clientId = String(body.clientId || "");
    if (!await clientAuth(request, env, clientId)) return json({ ok: false, message: "Tautan klien belum terverifikasi pada perangkat ini." }, 401);
    const consent = await db.prepare(`SELECT consent_id FROM tc_consents
      WHERE client_id=? AND consent_type='telecounseling'
        AND policy_version='telecounseling-informed-consent-v1' AND consent_status='granted'
      ORDER BY recorded_at DESC LIMIT 1`).bind(clientId).first();
    const latestConsent = await db.prepare(`SELECT consent_status FROM tc_consents
      WHERE client_id=? AND consent_type='telecounseling'
        AND policy_version='telecounseling-informed-consent-v1'
      ORDER BY recorded_at DESC LIMIT 1`).bind(clientId).first();
    if (!consent || latestConsent?.consent_status !== "granted") {
      return json({ ok: false, code: "TELECOUNSELING_CONSENT_REQUIRED", message: "Persetujuan layanan telekonseling perlu diberikan terlebih dahulu." }, 409);
    }
    const start = new Date(String(body.start || ""));
    const end = new Date(String(body.end || ""));
    const duration = (end.getTime() - start.getTime()) / 60000;
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || ![30,45,60].includes(duration) ||
        start.getTime() < Date.now() + 5 * 60 * 1000 || start.getTime() > Date.now() + 30 * 24 * 60 * 60 * 1000) {
      return json({ ok: false, message: "Pilih jadwal 30, 45, atau 60 menit dalam 30 hari ke depan." }, 400);
    }
    const consultationType = String(body.consultationType || "");
    if (!["initial_consultation","follow_up","psychoeducation"].includes(consultationType)) return json({ ok: false, message: "Jenis sesi tidak valid." }, 400);
    const assignment = await db.prepare(`SELECT a.assignment_id,a.counselor_user_id,p.timezone
      FROM tc_client_assignments a JOIN tc_users u ON u.user_id=a.counselor_user_id
      LEFT JOIN tc_counselor_profiles p ON p.user_id=u.user_id
      WHERE a.client_id=? AND a.assignment_status='active' AND u.account_status='active'`).bind(clientId).first();
    if (!assignment) return json({ ok: false, message: "Konselor utama belum ditetapkan." }, 409);
    const timezone = assignment.timezone || "Asia/Jakarta";
    const localStart = localParts(start.toISOString(), timezone);
    const localEnd = localParts(end.toISOString(), timezone);
    if (!localStart || !localEnd || localStart.date !== localEnd.date || localStart.weekday !== localEnd.weekday) {
      return json({ ok: false, message: "Jadwal harus berada pada hari lokal yang sama." }, 400);
    }
    const slot = await db.prepare(`SELECT availability_id FROM tc_counselor_availability
      WHERE counselor_user_id=? AND is_active=1 AND weekday=? AND timezone=?
        AND effective_from<=? AND (effective_until IS NULL OR effective_until>=?)
        AND start_local_time<=? AND end_local_time>=? LIMIT 1`)
      .bind(assignment.counselor_user_id, localStart.weekday, timezone, localStart.date, localStart.date, localStart.time, localEnd.time).first();
    if (!slot) return json({ ok: false, message: "Waktu tersebut tidak termasuk jadwal konselor yang tersedia." }, 409);
    const conflict = await db.prepare(`SELECT booking_id FROM tc_bookings
      WHERE counselor_user_id=? AND booking_status IN ('requested','approved','meet_pending','confirmed','reschedule_requested')
        AND requested_start_utc < ? AND requested_end_utc > ? LIMIT 1`)
      .bind(assignment.counselor_user_id, end.toISOString(), start.toISOString()).first();
    if (conflict) return json({ ok: false, message: "Jadwal baru saja diambil atau bertabrakan dengan sesi lain. Pilih waktu berbeda." }, 409);
    const now = nowIso();
    const bookingId = token(18);
    const idempotency = String(request.headers.get("Idempotency-Key") || token(24)).slice(0, 100);
    let bookingInsert;
    try {
      const batch = await db.batch([
        db.prepare("INSERT INTO tc_client_links(client_id,linked_at,link_status) VALUES(?,?,'active') ON CONFLICT(client_id) DO UPDATE SET link_status='active'").bind(clientId, now),
        db.prepare(`INSERT INTO tc_bookings(booking_id,client_id,counselor_user_id,requested_start_utc,requested_end_utc,timezone,
          consultation_type,booking_status,requested_at,idempotency_key)
          SELECT ?,?,?,?,?,?,?,'requested',?,?
          WHERE NOT EXISTS (
            SELECT 1 FROM tc_bookings
            WHERE counselor_user_id=?
              AND booking_status IN ('requested','approved','meet_pending','confirmed','reschedule_requested')
              AND requested_start_utc < ? AND requested_end_utc > ?
          )`)
          .bind(bookingId, clientId, assignment.counselor_user_id, start.toISOString(), end.toISOString(),
            timezone, consultationType, now, idempotency, assignment.counselor_user_id, end.toISOString(), start.toISOString())
      ]);
      bookingInsert = batch && batch[1];
    } catch (_) { return json({ ok: false, message: "Permintaan jadwal tidak dapat disimpan. Slot mungkin baru saja diambil atau permintaan ini pernah dikirim." }, 409); }
    if (!bookingInsert?.meta?.changes) {
      return json({ ok: false, code: "BOOKING_SLOT_CONFLICT", message: "Slot tersebut baru saja diambil. Pilih waktu lain." }, 409);
    }
    await audit(db, null, clientId, "telecounseling_booking_requested", "booking", bookingId, { consultationType });
    return json({ ok: true, bookingId, status: "requested", requestedStart: start.toISOString(), requestedEnd: end.toISOString() }, 201);
  }

  async function getGoogleAccessToken(db, env) {
    const row = await db.prepare(`SELECT refresh_token_ciphertext,connection_status
      FROM tc_google_central_integration WHERE integration_key='central'`).first();
    if (!row || row.connection_status !== "connected" || !row.refresh_token_ciphertext) throw new Error("GOOGLE_NOT_CONNECTED");
    const refreshToken = await decryptText(row.refresh_token_ciphertext, env);
    const form = new URLSearchParams({
      client_id: String(env.GOOGLE_CLIENT_ID || ""),
      client_secret: String(env.GOOGLE_CLIENT_SECRET || ""),
      refresh_token: refreshToken,
      grant_type: "refresh_token"
    });
    const response = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) throw new Error("GOOGLE_TOKEN_REFRESH_FAILED");
    return data.access_token;
  }

  async function createGoogleEvent(db, env, booking, counselor) {
    const accessToken = await getGoogleAccessToken(db, env);
    const stableId = (await sha256("tc-" + booking.booking_id)).slice(0, 32);
    const requestId = (await sha256("meet-" + booking.booking_id)).slice(0, 40);
    const event = {
      id: stableId,
      summary: "Sesi Telekonseling",
      description: "Sesi telekonseling terjadwal. Catatan klinis disimpan terpisah di aplikasi dan tidak dicantumkan pada undangan kalender.",
      start: { dateTime: booking.requested_start_utc, timeZone: "UTC" },
      end: { dateTime: booking.requested_end_utc, timeZone: "UTC" },
      attendees: [{ email: counselor.email }],
      conferenceData: { createRequest: { requestId, conferenceSolutionKey: { type: "hangoutsMeet" } } },
      guestsCanModify: false,
      guestsCanInviteOthers: false
    };
    let response = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all", {
      method: "POST", headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" }, body: JSON.stringify(event)
    });
    if (response.status === 409) {
      response = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events/" + stableId, {
        headers: { Authorization: "Bearer " + accessToken }
      });
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.id) throw new Error("GOOGLE_EVENT_CREATE_FAILED");
    const meet = (data.conferenceData?.entryPoints || []).find(x => x.entryPointType === "video" && typeof x.uri === "string")?.uri || data.hangoutLink || null;
    return { eventId: data.id, conferenceId: data.conferenceData?.conferenceId || null, meetUrl: meet };
  }

  async function approveBooking(request, bookingId, db, user, decision, env) {
    const booking = await db.prepare(`SELECT b.*,a.assignment_id FROM tc_bookings b
      JOIN tc_client_assignments a ON a.client_id=b.client_id AND a.counselor_user_id=b.counselor_user_id
      WHERE b.booking_id=? AND a.assignment_status='active'`).bind(bookingId).first();
    if (!booking || booking.counselor_user_id !== user.userId) return json({ ok: false, message: "Hanya konselor utama aktif yang dapat memutuskan jadwal ini." }, 403);

    const allowedRetryStates = ["requested","reschedule_requested","meet_failed","approved"];
    if (!allowedRetryStates.includes(booking.booking_status)) {
      return json({ ok: false, message: "Status booking tidak dapat diputuskan kembali." }, 409);
    }

    if (decision === "reject") {
      if (booking.booking_status === "approved") {
        const existing = await db.prepare("SELECT session_id FROM tc_sessions WHERE booking_id=?").bind(bookingId).first();
        if (existing) return json({ ok: false, message: "Meet sudah mulai diproses. Batalkan sesi melalui alur pembatalan." }, 409);
      }
      const rejected = await db.prepare(`UPDATE tc_bookings SET booking_status='rejected',decided_at=?,decision_reason_code='counselor_rejected'
        WHERE booking_id=? AND counselor_user_id=? AND booking_status IN ('requested','reschedule_requested','meet_failed','approved')`)
        .bind(nowIso(), bookingId, user.userId).run();
      if (!rejected?.meta?.changes) return json({ ok: false, message: "Booking berubah pada sesi lain. Muat ulang sebelum memutuskan." }, 409);
      await audit(db, user.userId, booking.client_id, "telecounseling_booking_rejected", "booking", bookingId);
      return json({ ok: true, status: "rejected" });
    }

    let existingSession = await db.prepare("SELECT * FROM tc_sessions WHERE booking_id=?").bind(bookingId).first();
    if (existingSession) {
      if (existingSession.meet_provisioning_status === "pending") {
        try { await completePendingMeet(db, env, existingSession); } catch (_) {}
        existingSession = await db.prepare("SELECT * FROM tc_sessions WHERE booking_id=?").bind(bookingId).first();
      }
      return json({
        ok: true, status: existingSession.meet_provisioning_status === "success" ? "confirmed" : "meet_pending",
        sessionId: existingSession.session_id, meetReady: existingSession.meet_provisioning_status === "success",
        reused: true
      });
    }

    if (booking.booking_status !== "approved") {
      const now = nowIso();
      const claim = await db.prepare(`UPDATE tc_bookings SET booking_status='approved',approved_by=?,decided_at=?,decision_reason_code=NULL
        WHERE booking_id=? AND counselor_user_id=? AND booking_status IN ('requested','reschedule_requested','meet_failed')`)
        .bind(user.userId, now, bookingId, user.userId).run();
      if (!claim?.meta?.changes) return json({ ok: false, message: "Booking sedang diproses atau telah berubah. Muat ulang daftar jadwal." }, 409);
    }

    let meet;
    try {
      meet = await createGoogleEvent(db, env, booking, user);
    } catch (error) {
      if (String(error.message) === "GOOGLE_NOT_CONNECTED") return json({ ok: false, code: "GOOGLE_NOT_CONNECTED", message: "Akun Google pusat belum dihubungkan." }, 503);
      return json({ ok: false, code: "MEET_CREATION_FAILED", message: "Google Calendar/Meet belum berhasil membuat sesi. Status persetujuan tersimpan dan pembuatan Meet dapat dicoba ulang." }, 502);
    }

    const sessionId = token(18);
    const now = nowIso();
    const encrypted = meet.meetUrl ? await encryptText(meet.meetUrl, env) : null;
    try {
      await db.batch([
        db.prepare(`UPDATE tc_bookings SET booking_status=?,approved_by=?,decided_at=?,decision_reason_code=NULL
          WHERE booking_id=? AND counselor_user_id=? AND booking_status='approved'`)
          .bind(meet.meetUrl ? "confirmed" : "meet_pending", user.userId, now, bookingId, user.userId),
        db.prepare(`INSERT INTO tc_sessions(session_id,booking_id,google_calendar_event_id,google_conference_id,
          meet_url_ciphertext,meet_url_key_version,meet_provisioning_status,session_status,created_at,updated_at)
          VALUES(?,?,?,?,?,?,?,?,?,?)`)
          .bind(sessionId, bookingId, meet.eventId, meet.conferenceId, encrypted,
            encrypted ? String(env.TC_ENCRYPTION_KEY_VERSION || "v1") : null,
            encrypted ? "success" : "pending", encrypted ? "confirmed" : "provisioning", now, now)
      ]);
    } catch (_) {
      const existing = await db.prepare("SELECT session_id,meet_provisioning_status FROM tc_sessions WHERE booking_id=?").bind(bookingId).first();
      if (existing) return json({ ok: true, status: existing.meet_provisioning_status === "success" ? "confirmed" : "meet_pending",
        sessionId: existing.session_id, meetReady: existing.meet_provisioning_status === "success", reused: true });
      return json({ ok: false, message: "Meet telah dibuat tetapi pencatatan sesi di database gagal. Coba ulangi pembuatan Meet; event Google menggunakan ID idempoten." }, 500);
    }
    await audit(db, user.userId, booking.client_id, "telecounseling_booking_approved", "booking", bookingId, { meetReady: Boolean(meet.meetUrl) });
    return json({ ok: true, status: meet.meetUrl ? "confirmed" : "meet_pending", sessionId, meetReady: Boolean(meet.meetUrl) });
  }

  async function completePendingMeet(db, env, session) {
    if (session.meet_provisioning_status !== "pending" || !session.google_calendar_event_id) return false;
    const accessToken = await getGoogleAccessToken(db, env);
    const response = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events/" + encodeURIComponent(session.google_calendar_event_id), {
      headers: { Authorization: "Bearer " + accessToken }
    });
    const event = await response.json().catch(() => ({}));
    if (!response.ok) return false;
    const meetUrl = (event.conferenceData?.entryPoints || []).find(x => x.entryPointType === "video" && typeof x.uri === "string")?.uri || event.hangoutLink || null;
    if (!meetUrl) return false;
    const encrypted = await encryptText(meetUrl, env);
    const now = nowIso();
    await db.batch([
      db.prepare("UPDATE tc_sessions SET meet_url_ciphertext=?,meet_url_key_version=?,meet_provisioning_status='success',session_status='confirmed',updated_at=? WHERE session_id=? AND meet_provisioning_status='pending'")
        .bind(encrypted, String(env.TC_ENCRYPTION_KEY_VERSION || "v1"), now, session.session_id),
      db.prepare("UPDATE tc_bookings SET booking_status='confirmed' WHERE booking_id=? AND booking_status='meet_pending'")
        .bind(session.booking_id)
    ]);
    return true;
  }

  async function cancelGoogleEvent(db, env, eventId) {
    if (!eventId) return true;
    const accessToken = await getGoogleAccessToken(db, env);
    const response = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events/" +
      encodeURIComponent(eventId) + "?sendUpdates=all", {
      method: "DELETE",
      headers: { Authorization: "Bearer " + accessToken }
    });
    if (response.ok || response.status === 404 || response.status === 410) return true;
    throw new Error("GOOGLE_EVENT_CANCEL_FAILED");
  }

  async function cancelBooking(request, bookingId, db, env, actorType, user = null) {
    let clientId = "";
    let booking = null;
    if (actorType === "client") {
      const parsed = await readBody(request, 8192);
      if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
      clientId = String(parsed.body?.clientId || "");
      if (!await clientAuth(request, env, clientId)) {
        return json({ ok: false, message: "Tautan klien belum terverifikasi pada perangkat ini." }, 401);
      }
      booking = await db.prepare("SELECT * FROM tc_bookings WHERE booking_id=? AND client_id=?")
        .bind(bookingId, clientId).first();
    } else {
      booking = await db.prepare(`SELECT b.* FROM tc_bookings b
        JOIN tc_client_assignments a ON a.client_id=b.client_id AND a.counselor_user_id=b.counselor_user_id
        WHERE b.booking_id=? AND a.assignment_status='active'`)
        .bind(bookingId).first();
      if (!booking || !user || booking.counselor_user_id !== user.userId || !hasRole(user, "counselor")) {
        return json({ ok: false, message: "Hanya konselor utama aktif yang dapat membatalkan sesi ini." }, 403);
      }
      clientId = booking.client_id;
    }
    if (!booking) return json({ ok: false, message: "Booking tidak ditemukan." }, 404);
    if (booking.booking_status === "cancelled") return json({ ok: true, status: "cancelled", alreadyCancelled: true });
    if (["completed","no_show","rejected"].includes(booking.booking_status)) {
      return json({ ok: false, message: "Booking yang sudah selesai, tidak hadir, atau ditolak tidak dapat dibatalkan." }, 409);
    }

    const session = await db.prepare("SELECT * FROM tc_sessions WHERE booking_id=?").bind(bookingId).first();
    if (session && ["in_progress","completed","no_show"].includes(session.session_status)) {
      return json({ ok: false, message: "Sesi yang sedang berlangsung atau telah selesai tidak dapat dibatalkan dari portal booking." }, 409);
    }
    if (session?.google_calendar_event_id) {
      try { await cancelGoogleEvent(db, env, session.google_calendar_event_id); }
      catch (_) {
        return json({ ok: false, code: "GOOGLE_EVENT_CANCEL_FAILED",
          message: "Acara Google Calendar belum berhasil dibatalkan. Status booking tidak diubah; coba kembali." }, 502);
      }
    }

    const allowed = ["requested","approved","meet_pending","confirmed","meet_failed","reschedule_requested"];
    const updated = await db.prepare(`UPDATE tc_bookings SET booking_status='cancelled',decided_at=?,
      decision_reason_code=? WHERE booking_id=? AND booking_status IN (?,?,?,?,?,?)`)
      .bind(nowIso(), actorType === "client" ? "cancelled_by_client" : "cancelled_by_counselor",
        bookingId, ...allowed).run();
    if (!updated?.meta?.changes) {
      return json({ ok: false, code: "BOOKING_CANCEL_CONFLICT",
        message: "Status booking berubah pada sesi lain. Muat ulang sebelum membatalkan." }, 409);
    }
    if (session) {
      await db.prepare("UPDATE tc_sessions SET session_status='cancelled',updated_at=? WHERE session_id=?")
        .bind(nowIso(), session.session_id).run();
    }
    await audit(db, actorType === "client" ? null : user.userId, clientId,
      "telecounseling_booking_cancelled", "booking", bookingId, { cancelledBy: actorType });
    return json({ ok: true, status: "cancelled" });
  }

  async function getCounselorBookings(db, user, env) {
    const rows = await db.prepare(`SELECT b.booking_id,b.client_id,b.requested_start_utc,b.requested_end_utc,b.timezone,
      b.consultation_type,b.booking_status,b.requested_at,s.session_id,s.meet_provisioning_status,
      s.meet_url_ciphertext,s.meet_url_key_version
      FROM tc_bookings b JOIN tc_client_assignments a ON a.client_id=b.client_id AND a.counselor_user_id=b.counselor_user_id
      LEFT JOIN tc_sessions s ON s.booking_id=b.booking_id
      WHERE b.counselor_user_id=? AND a.assignment_status='active'
      ORDER BY b.requested_start_utc DESC LIMIT 100`).bind(user.userId).all();
    const bookings = [];
    for (const row of rows.results || []) {
      if (row.meet_provisioning_status === "pending") {
        try {
          const pending = await db.prepare("SELECT * FROM tc_sessions WHERE session_id=?").bind(row.session_id).first();
          if (pending && await completePendingMeet(db, env, pending)) {
            row.meet_provisioning_status = "success";
            row.booking_status = "confirmed";
            const refreshed = await db.prepare("SELECT meet_url_ciphertext,meet_url_key_version FROM tc_sessions WHERE session_id=?").bind(row.session_id).first();
            row.meet_url_ciphertext = refreshed?.meet_url_ciphertext || null;
            row.meet_url_key_version = refreshed?.meet_url_key_version || null;
          }
        } catch (_) {}
      }
      let meetUrl = null;
      if (row.meet_url_ciphertext && row.meet_provisioning_status === "success") {
        try { meetUrl = await decryptText(row.meet_url_ciphertext, env); } catch (_) {}
      }
      bookings.push({ bookingId: row.booking_id, clientId: row.client_id, start: row.requested_start_utc,
        end: row.requested_end_utc, timezone: row.timezone, consultationType: row.consultation_type,
        status: row.booking_status, requestedAt: row.requested_at, sessionId: row.session_id || null,
        meetStatus: row.meet_provisioning_status || null, meetUrl });
    }
    return bookings;
  }

  async function startGoogleConnect(request, db, user, url, env) {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.TC_GOOGLE_CENTRAL_EMAIL) {
      return json({ ok: false, message: "Konfigurasi GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, dan TC_GOOGLE_CENTRAL_EMAIL perlu diisi di Worker Secrets." }, 503);
    }
    const state = token(32);
    const now = new Date();
    await db.prepare("INSERT INTO tc_oauth_states(state_hash,created_by_user_id,created_at,expires_at) VALUES(?,?,?,?)")
      .bind(await sha256(state), user.userId, now.toISOString(), new Date(now.getTime() + 10 * 60 * 1000).toISOString()).run();
    const redirectUri = String(env.TC_GOOGLE_REDIRECT_URI || new URL("/api/telecounseling/google/callback", url.origin).toString());
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.search = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: "code",
      scope: SESSION_SCOPES.join(" "), access_type: "offline", prompt: "consent",
      include_granted_scopes: "true", state, login_hint: env.TC_GOOGLE_CENTRAL_EMAIL
    }).toString();
    return Response.redirect(authUrl.toString(), 302);
  }

  async function googleCallback(request, url, db, env) {
    const state = String(url.searchParams.get("state") || "");
    const code = String(url.searchParams.get("code") || "");
    if (!state || state.length > 200 || !code || url.searchParams.get("error")) {
      return Response.redirect(new URL("/telecounseling.html?google=failed", url.origin).toString(), 302);
    }
    const stateHash = await sha256(state);
    const saved = await db.prepare("SELECT state_hash,created_by_user_id,expires_at FROM tc_oauth_states WHERE state_hash=? AND consumed_at IS NULL")
      .bind(stateHash).first();
    if (!saved || saved.expires_at <= nowIso()) return json({ ok: false, message: "State OAuth tidak valid atau kedaluwarsa." }, 400);
    const oauthAdmin = await db.prepare(`SELECT u.user_id FROM tc_users u
      JOIN tc_user_roles r ON r.user_id=u.user_id
      WHERE u.user_id=? AND u.account_status='active' AND r.role_code='system_admin'`)
      .bind(saved.created_by_user_id).first();
    if (!oauthAdmin) return json({ ok: false, message: "Pemilik koneksi Google tidak lagi memiliki akses administrator." }, 403);
    const consumed = await db.prepare("UPDATE tc_oauth_states SET consumed_at=? WHERE state_hash=? AND consumed_at IS NULL AND expires_at>?")
      .bind(nowIso(), stateHash, nowIso()).run();
    if (!consumed?.meta?.changes) return json({ ok: false, message: "State OAuth telah digunakan." }, 409);
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.TC_GOOGLE_CENTRAL_EMAIL) {
      return json({ ok: false, message: "Konfigurasi akun Google pusat belum lengkap." }, 503);
    }
    const redirectUri = String(env.TC_GOOGLE_REDIRECT_URI || new URL("/api/telecounseling/google/callback", url.origin).toString());
    const form = new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri, grant_type: "authorization_code" });
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form });
    const tokens = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokens.access_token || !tokens.refresh_token) {
      return Response.redirect(new URL("/telecounseling.html?google=reauthorize", url.origin).toString(), 302);
    }
    const grantedScopes = typeof tokens.scope === "string" ? tokens.scope.split(/\\s+/) : [];
    const calendarScope = "https://www.googleapis.com/auth/calendar.events";
    if (grantedScopes.length && !grantedScopes.includes(calendarScope)) {
      return Response.redirect(new URL("/telecounseling.html?google=reauthorize", url.origin).toString(), 302);
    }
    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: "Bearer " + tokens.access_token }
    });
    const profile = await profileResponse.json().catch(() => ({}));
    if (!profileResponse.ok || cleanEmail(profile.email) !== cleanEmail(env.TC_GOOGLE_CENTRAL_EMAIL) || profile.email_verified !== true) {
      return Response.redirect(new URL("/telecounseling.html?google=wrong-account", url.origin).toString(), 302);
    }
    const encrypted = await encryptText(tokens.refresh_token, env);
    await db.prepare(`INSERT INTO tc_google_central_integration(integration_key,google_account_email,refresh_token_ciphertext,
      encryption_key_version,granted_scopes_json,connection_status,connected_at,last_verified_at)
      VALUES('central',?,?,?,?,'connected',?,?)
      ON CONFLICT(integration_key) DO UPDATE SET google_account_email=excluded.google_account_email,
      refresh_token_ciphertext=excluded.refresh_token_ciphertext,encryption_key_version=excluded.encryption_key_version,
      granted_scopes_json=excluded.granted_scopes_json,connection_status='connected',last_verified_at=excluded.last_verified_at`)
      .bind(profile.email, encrypted, String(env.TC_ENCRYPTION_KEY_VERSION || "v1"), JSON.stringify(SESSION_SCOPES), nowIso(), nowIso()).run();
    return Response.redirect(new URL("/telecounseling.html?google=connected", url.origin).toString(), 302);
  }

  async function sessionNotes(request, sessionId, db, user, env, method) {
    const session = await db.prepare(`SELECT s.session_id,s.booking_id,b.client_id,b.counselor_user_id,a.assignment_id
      FROM tc_sessions s JOIN tc_bookings b ON b.booking_id=s.booking_id
      JOIN tc_client_assignments a ON a.client_id=b.client_id AND a.counselor_user_id=b.counselor_user_id
      WHERE s.session_id=? AND a.assignment_status='active'`).bind(sessionId).first();
    if (!session || session.counselor_user_id !== user.userId || !hasRole(user, "counselor")) {
      return json({ ok: false, message: "Catatan hanya dapat diakses konselor utama yang sedang ditugaskan." }, 403);
    }
    const note = await db.prepare("SELECT * FROM tc_session_notes WHERE session_id=? AND counselor_user_id=?")
      .bind(sessionId, user.userId).first();
    if (method === "GET") {
      if (!note) return json({ ok: true, note: null, revision: 0, status: "draft" });
      let payload;
      try { payload = JSON.parse(await decryptText(note.note_ciphertext, env)); }
      catch (_) { return json({ ok: false, message: "Catatan terenkripsi tidak dapat dibuka. Periksa kunci enkripsi." }, 500); }
      await audit(db, user.userId, session.client_id, "telecounseling_note_viewed", "session_note", note.note_id);
      return json({ ok: true, note: payload, revision: note.revision, status: note.note_status, updatedAt: note.updated_at });
    }
    const parsed = await readBody(request, 40000);
    if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
    const body = parsed.body || {};
    const input = body.note;
    const allowed = ["subjective", "objective", "assessment", "plan", "intervention", "followUp"];
    if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some(k => !allowed.includes(k))) {
      return json({ ok: false, message: "Format catatan sesi tidak valid." }, 400);
    }
    const clean = {};
    let total = 0;
    for (const key of allowed) {
      const value = String(input[key] || "").trim();
      if (value.length > 8000) return json({ ok: false, message: "Setiap bagian catatan maksimal 8.000 karakter." }, 400);
      clean[key] = value; total += value.length;
    }
    if (total > 30000) return json({ ok: false, message: "Catatan sesi melebihi batas ukuran." }, 413);
    const expected = Number(body.expectedRevision);
    if (!Number.isInteger(expected) || expected < 0) return json({ ok: false, message: "Nomor revisi catatan tidak valid." }, 400);
    if (note && note.note_status === "final") return json({ ok: false, code: "NOTE_FINAL_LOCKED", message: "Catatan final terkunci dan tidak dapat diubah." }, 409);
    if ((note?.revision || 0) !== expected) return json({ ok: false, code: "NOTE_REVISION_CONFLICT", revision: note?.revision || 0, message: "Catatan berubah di perangkat lain. Muat ulang sebelum menyimpan." }, 409);
    const status = body.status === "final" ? "final" : "draft";
    const ciphertext = await encryptText(JSON.stringify(clean), env);
    const now = nowIso();
    const keyVersion = String(env.TC_ENCRYPTION_KEY_VERSION || "v1");
    if (!note) {
      const noteId = token(18);
      try {
        await db.prepare(`INSERT INTO tc_session_notes(note_id,session_id,booking_id,client_id,assignment_id,counselor_user_id,
          note_ciphertext,encryption_key_version,note_status,revision,created_at,updated_at,finalized_at)
          VALUES(?,?,?,?,?,?,?,?,?,1,?,?,?)`)
          .bind(noteId, sessionId, session.booking_id, session.client_id, session.assignment_id, user.userId,
            ciphertext, keyVersion, status, now, now, status === "final" ? now : null).run();
      } catch (_) { return json({ ok: false, message: "Catatan tidak dapat disimpan karena penugasan berubah atau sesi tidak valid." }, 409); }
      await audit(db, user.userId, session.client_id, status === "final" ? "telecounseling_note_finalized" : "telecounseling_note_saved", "session_note", noteId);
      return json({ ok: true, revision: 1, status });
    }
    try {
      await db.batch([
        db.prepare(`INSERT INTO tc_session_note_revisions(revision_id,note_id,revision,note_ciphertext,encryption_key_version,saved_by_user_id,saved_at)
          VALUES(?,?,?,?,?,?,?)`).bind(token(18), note.note_id, note.revision, note.note_ciphertext, note.encryption_key_version, user.userId, now),
        db.prepare(`UPDATE tc_session_notes SET note_ciphertext=?,encryption_key_version=?,note_status=?,revision=revision+1,
          updated_at=?,finalized_at=? WHERE note_id=? AND revision=? AND note_status='draft'`)
          .bind(ciphertext, keyVersion, status, now, status === "final" ? now : null, note.note_id, expected)
      ]);
    } catch (_) { return json({ ok: false, message: "Catatan tidak berhasil diperbarui." }, 409); }
    await audit(db, user.userId, session.client_id, status === "final" ? "telecounseling_note_finalized" : "telecounseling_note_saved", "session_note", note.note_id, { revision: expected + 1 });
    return json({ ok: true, revision: expected + 1, status });
  }

  async function handle(request, url, env) {
    if (!url.pathname.startsWith("/api/telecounseling/")) return null;
    if (!isSameOrigin(request) && request.method !== "GET") return json({ ok: false, message: "Permintaan lintas-origin ditolak." }, 403);
    const db = env.TELECOUNSELING_DB;
    if (!db) return json({ ok: false, code: "TELECOUNSELING_DB_NOT_BOUND", message: "Database Telekonseling belum dipasang pada environment ini." }, 503);
    try {
      const path = url.pathname;
      const method = request.method;

      if (path === "/api/telecounseling/google/callback" && method === "GET") return await googleCallback(request, url, db, env);
      if (path === "/api/telecounseling/admin/bootstrap" && method === "POST") return await adminBootstrap(request, db, env);
      if (path === "/api/telecounseling/invitations/accept" && method === "POST") return await acceptInvitation(request, db);

      if (path === "/api/telecounseling/auth/login" && method === "POST") return await login(request, db);
      if (path === "/api/telecounseling/auth/logout" && method === "POST") {
        const raw = parseCookies(request)[SESSION_COOKIE] || "";
        if (raw) await db.prepare("UPDATE tc_auth_sessions SET revoked_at=? WHERE session_id_hash=? AND revoked_at IS NULL")
          .bind(nowIso(), await sha256(raw)).run();
        return json({ ok: true }, 200, { "Set-Cookie": expiredCookie() });
      }
      const auth = await requireUser(request, db);
      if (auth.response) return auth.response;
      const user = auth.user;

      if (path === "/api/telecounseling/auth/me" && method === "GET") return json({ ok: true, user });
      if (path === "/api/telecounseling/profile" && ["GET","POST"].includes(method)) return await counselorProfile(request, db, user, method);
      if (!user.roles.length) return json({ ok: false, message: "Akun tidak memiliki peran Telekonseling." }, 403);

      if (path === "/api/telecounseling/admin/overview" && method === "GET") {
        if (!hasRole(user, "system_admin")) return json({ ok: false, message: "Administrator diperlukan." }, 403);
        return json({ ok: true, overview: await adminOverview(db) });
      }
      if (path === "/api/telecounseling/admin/users" && method === "GET") {
        if (!hasRole(user, "system_admin")) return json({ ok: false, message: "Administrator diperlukan." }, 403);
        const rows = await db.prepare(`SELECT u.user_id,u.email,u.display_name,u.account_status,u.created_at,
          p.professional_title,p.profession FROM tc_users u JOIN tc_user_roles r ON r.user_id=u.user_id
          LEFT JOIN tc_counselor_profiles p ON p.user_id=u.user_id WHERE r.role_code='counselor'
          ORDER BY u.created_at DESC LIMIT 200`).all();
        return json({ ok: true, counselors: rows.results || [] });
      }
      if (path === "/api/telecounseling/admin/invitations" && method === "POST") {
        if (!hasRole(user, "system_admin")) return json({ ok: false, message: "Administrator diperlukan." }, 403);
        return await createInvitation(request, db, user, url);
      }
      if (path === "/api/telecounseling/admin/assignments" && method === "POST") {
        if (!hasRole(user, "system_admin")) return json({ ok: false, message: "Administrator diperlukan." }, 403);
        return await setAssignment(request, db, user);
      }
      if (path === "/api/telecounseling/admin/assignments" && method === "GET") {
        if (!hasRole(user, "system_admin")) return json({ ok: false, message: "Administrator diperlukan." }, 403);
        const rows = await db.prepare(`SELECT a.assignment_id,a.client_id,a.counselor_user_id,a.assigned_at,
          u.display_name AS counselor_name,u.email AS counselor_email FROM tc_client_assignments a
          JOIN tc_users u ON u.user_id=a.counselor_user_id WHERE a.assignment_status='active'
          ORDER BY a.assigned_at DESC LIMIT 300`).all();
        return json({ ok: true, assignments: rows.results || [] });
      }
      if (path === "/api/telecounseling/google/status" && method === "GET") {
        if (!hasRole(user, "system_admin")) return json({ ok: false, message: "Administrator diperlukan." }, 403);
        const row = await db.prepare("SELECT google_account_email,connection_status,connected_at,last_verified_at FROM tc_google_central_integration WHERE integration_key='central'").first();
        return json({ ok: true, integration: row || { connection_status: "not_connected", google_account_email: null } });
      }
      if (path === "/api/telecounseling/google/start" && method === "GET") {
        if (!hasRole(user, "system_admin")) return json({ ok: false, message: "Administrator diperlukan." }, 403);
        return await startGoogleConnect(request, db, user, url, env);
      }
      if (path === "/api/telecounseling/availability" && method === "GET") {
        if (!hasRole(user, "counselor")) return json({ ok: false, message: "Akun konselor diperlukan." }, 403);
        const rows = await db.prepare("SELECT availability_id,weekday,start_local_time,end_local_time,timezone,effective_from,effective_until FROM tc_counselor_availability WHERE counselor_user_id=? AND is_active=1 ORDER BY weekday,start_local_time").bind(user.userId).all();
        return json({ ok: true, slots: rows.results || [] });
      }
      if (path === "/api/telecounseling/availability" && method === "POST") {
        if (!hasRole(user, "counselor")) return json({ ok: false, message: "Akun konselor diperlukan." }, 403);
        return await saveAvailability(request, db, user);
      }
      if (path === "/api/telecounseling/bookings" && method === "GET") {
        if (!hasRole(user, "counselor")) return json({ ok: false, message: "Akun konselor diperlukan." }, 403);
        return json({ ok: true, bookings: await getCounselorBookings(db, user, env) });
      }
      const counselorCancelId = getPathId(path, "/api/telecounseling/bookings", "/cancel");
      if (counselorCancelId && method === "POST") {
        if (!hasRole(user, "counselor")) return json({ ok: false, message: "Akun konselor diperlukan." }, 403);
        return await cancelBooking(request, counselorCancelId, db, env, "counselor", user);
      }
      const clientCancelId = getPathId(path, "/api/telecounseling/client/bookings", "/cancel");
      if (clientCancelId && method === "POST") {
        return await cancelBooking(request, clientCancelId, db, env, "client");
      }
      const decisionId = getPathId(path, "/api/telecounseling/bookings", "/decision");
      if (decisionId && method === "POST") {
        if (!hasRole(user, "counselor")) return json({ ok: false, message: "Akun konselor diperlukan." }, 403);
        const parsed = await readBody(request, 8192);
        if (parsed.error) return json({ ok: false, message: parsed.error }, 400);
        const decision = String(parsed.body?.decision || "");
        if (!["approve","reject"].includes(decision)) return json({ ok: false, message: "Keputusan tidak valid." }, 400);
        return await approveBooking(request, decisionId, db, user, decision, env);
      }
      const noteId = getPathId(path, "/api/telecounseling/sessions", "/notes");
      if (noteId && ["GET","PUT"].includes(method)) {
        if (!hasRole(user, "counselor")) return json({ ok: false, message: "Akun konselor diperlukan." }, 403);
        return await sessionNotes(request, noteId, db, user, env, method);
      }
      if (path === "/api/telecounseling/client/consent" && method === "GET") return await clientConsent(request, url, db, env);
      if (path === "/api/telecounseling/client/consent" && method === "POST") return await saveClientConsent(request, db, env);
      if (path === "/api/telecounseling/client/availability" && method === "GET") return await clientAvailability(request, url, db, env);
      if (path === "/api/telecounseling/client/bookings" && method === "GET") return await clientBookings(request, url, db, env);
      if (path === "/api/telecounseling/client/bookings" && method === "POST") return await createBooking(request, db, env);

      return json({ ok: false, message: "Endpoint Telekonseling tidak ditemukan." }, 404);
    } catch (error) {
      console.error("Telecounseling API error", String(error?.message || "unknown").slice(0, 160));
      return json({ ok: false, message: "Layanan Telekonseling mengalami kendala internal." }, 500);
    }
  }
  return { handle };
}
