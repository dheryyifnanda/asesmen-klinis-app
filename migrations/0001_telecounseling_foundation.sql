-- Telekonseling foundation: identity, single-primary assignment, booking, and central Google integration.
-- This migration is additive. It does not move or delete existing ASESMEN_KV records.
-- D1 enforces foreign keys by default; do not attempt to toggle PRAGMA foreign_keys.

CREATE TABLE IF NOT EXISTS tc_users (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  display_name TEXT NOT NULL,
  account_status TEXT NOT NULL DEFAULT 'pending_invite'
    CHECK (account_status IN ('pending_invite','active','suspended','disabled')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tc_roles (
  role_code TEXT PRIMARY KEY
    CHECK (role_code IN ('system_admin','counselor','client','supervisor')),
  role_name TEXT NOT NULL
);

INSERT OR IGNORE INTO tc_roles(role_code, role_name) VALUES
  ('system_admin','System administrator'),
  ('counselor','Counselor'),
  ('client','Client'),
  ('supervisor','Clinical supervisor');

CREATE TABLE IF NOT EXISTS tc_user_roles (
  user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  role_code TEXT NOT NULL REFERENCES tc_roles(role_code) ON DELETE RESTRICT,
  granted_by TEXT REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  granted_at TEXT NOT NULL,
  PRIMARY KEY (user_id, role_code)
);

CREATE TABLE IF NOT EXISTS tc_user_credentials (
  user_id TEXT PRIMARY KEY REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_algorithm TEXT NOT NULL CHECK (password_algorithm = 'PBKDF2-HMAC-SHA256'),
  iterations INTEGER NOT NULL CHECK (iterations >= 600000),
  changed_at TEXT NOT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  locked_until TEXT
);

CREATE TABLE IF NOT EXISTS tc_auth_sessions (
  session_id_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  revoked_at TEXT,
  user_agent_hash TEXT,
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_tc_auth_sessions_user_active
  ON tc_auth_sessions(user_id, expires_at) WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS tc_invitations (
  invitation_id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE,
  intended_role TEXT NOT NULL REFERENCES tc_roles(role_code) ON DELETE RESTRICT,
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  revoked_at TEXT,
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_tc_invitations_email
  ON tc_invitations(email, expires_at) WHERE accepted_at IS NULL AND revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS tc_counselor_profiles (
  user_id TEXT PRIMARY KEY REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  professional_title TEXT,
  profession TEXT,
  photo_object_key TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  profile_updated_at TEXT NOT NULL
);

-- Maps the existing opaque client ID to Telekonseling without copying clinical data or names.
CREATE TABLE IF NOT EXISTS tc_client_links (
  client_id TEXT PRIMARY KEY,
  linked_at TEXT NOT NULL,
  link_status TEXT NOT NULL DEFAULT 'active'
    CHECK (link_status IN ('active','archived'))
);

-- A client may have only one active counselor assignment at a time.
-- A handover closes the previous assignment before activating the next one.
CREATE TABLE IF NOT EXISTS tc_client_assignments (
  assignment_id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES tc_client_links(client_id) ON DELETE RESTRICT,
  counselor_user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  assigned_by TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  assigned_at TEXT NOT NULL,
  ended_at TEXT,
  assignment_status TEXT NOT NULL DEFAULT 'active'
    CHECK (assignment_status IN ('active','ended','revoked')),
  handover_reason_code TEXT,
  CHECK (
    (assignment_status = 'active' AND ended_at IS NULL) OR
    (assignment_status IN ('ended','revoked') AND ended_at IS NOT NULL)
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_tc_one_active_assignment_per_client
  ON tc_client_assignments(client_id) WHERE assignment_status = 'active';
CREATE INDEX IF NOT EXISTS idx_tc_assignments_counselor_active
  ON tc_client_assignments(counselor_user_id, assignment_status);

-- Only active counselor accounts may receive a primary client assignment.
CREATE TRIGGER IF NOT EXISTS trg_tc_assignment_requires_active_counselor_insert
BEFORE INSERT ON tc_client_assignments
WHEN NEW.assignment_status = 'active'
 AND NOT EXISTS (
   SELECT 1 FROM tc_users u
   JOIN tc_user_roles r ON r.user_id = u.user_id
   WHERE u.user_id = NEW.counselor_user_id
     AND u.account_status = 'active'
     AND r.role_code = 'counselor'
 )
BEGIN
  SELECT RAISE(ABORT, 'active_counselor_account_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_tc_assignment_requires_active_counselor_update
BEFORE UPDATE OF counselor_user_id, assignment_status ON tc_client_assignments
WHEN NEW.assignment_status = 'active'
 AND NOT EXISTS (
   SELECT 1 FROM tc_users u
   JOIN tc_user_roles r ON r.user_id = u.user_id
   WHERE u.user_id = NEW.counselor_user_id
     AND u.account_status = 'active'
     AND r.role_code = 'counselor'
 )
BEGIN
  SELECT RAISE(ABORT, 'active_counselor_account_required');
END;


CREATE TABLE IF NOT EXISTS tc_counselor_availability (
  availability_id TEXT PRIMARY KEY,
  counselor_user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_local_time TEXT NOT NULL,
  end_local_time TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  effective_from TEXT NOT NULL,
  effective_until TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  CHECK (end_local_time > start_local_time),
  CHECK (effective_until IS NULL OR effective_until >= effective_from)
);
CREATE INDEX IF NOT EXISTS idx_tc_availability_counselor
  ON tc_counselor_availability(counselor_user_id, is_active, weekday);

CREATE TABLE IF NOT EXISTS tc_bookings (
  booking_id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES tc_client_links(client_id) ON DELETE RESTRICT,
  counselor_user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  requested_start_utc TEXT NOT NULL,
  requested_end_utc TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  consultation_type TEXT NOT NULL,
  client_request_ciphertext TEXT,
  client_request_key_version TEXT,
  booking_status TEXT NOT NULL DEFAULT 'requested'
    CHECK (booking_status IN (
      'requested','approved','meet_pending','confirmed','reschedule_requested',
      'rejected','cancelled','completed','no_show','meet_failed'
    )),
  requested_at TEXT NOT NULL,
  decided_at TEXT,
  approved_by TEXT REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  decision_reason_code TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  CHECK (requested_end_utc > requested_start_utc),
  CHECK (
    (booking_status IN ('approved','meet_pending','confirmed','completed','no_show')
      AND approved_by = counselor_user_id AND decided_at IS NOT NULL)
    OR booking_status NOT IN ('approved','meet_pending','confirmed','completed','no_show')
  )
);
CREATE INDEX IF NOT EXISTS idx_tc_bookings_counselor_time
  ON tc_bookings(counselor_user_id, requested_start_utc, booking_status);
CREATE INDEX IF NOT EXISTS idx_tc_bookings_client_time
  ON tc_bookings(client_id, requested_start_utc);

-- Enforce the one-primary-counselor rule when a booking is created.
CREATE TRIGGER IF NOT EXISTS trg_tc_booking_requires_primary_assignment_insert
BEFORE INSERT ON tc_bookings
WHEN NOT EXISTS (
  SELECT 1 FROM tc_client_assignments a
  WHERE a.client_id = NEW.client_id
    AND a.counselor_user_id = NEW.counselor_user_id
    AND a.assignment_status = 'active'
)
BEGIN
  SELECT RAISE(ABORT, 'client_primary_counselor_assignment_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_tc_booking_requires_primary_assignment_update
BEFORE UPDATE OF client_id, counselor_user_id ON tc_bookings
WHEN NOT EXISTS (
  SELECT 1 FROM tc_client_assignments a
  WHERE a.client_id = NEW.client_id
    AND a.counselor_user_id = NEW.counselor_user_id
    AND a.assignment_status = 'active'
)
BEGIN
  SELECT RAISE(ABORT, 'client_primary_counselor_assignment_required');
END;

-- Only the currently assigned counselor may approve the booking.
CREATE TRIGGER IF NOT EXISTS trg_tc_booking_approval_by_assigned_counselor
BEFORE UPDATE OF booking_status, approved_by ON tc_bookings
WHEN NEW.booking_status IN ('approved','meet_pending','confirmed')
 AND (
   NEW.approved_by IS NOT NEW.counselor_user_id OR
   NOT EXISTS (
     SELECT 1 FROM tc_client_assignments a
     WHERE a.client_id = NEW.client_id
       AND a.counselor_user_id = NEW.counselor_user_id
       AND a.assignment_status = 'active'
       AND EXISTS (
         SELECT 1 FROM tc_users u
         JOIN tc_user_roles r ON r.user_id = u.user_id
         WHERE u.user_id = NEW.counselor_user_id
           AND u.account_status = 'active'
           AND r.role_code = 'counselor'
       )
   )
 )
BEGIN
  SELECT RAISE(ABORT, 'booking_must_be_approved_by_active_primary_counselor');
END;

-- Central host credentials are ciphertext only. Plaintext tokens must never be stored here.
CREATE TABLE IF NOT EXISTS tc_google_central_integration (
  integration_key TEXT PRIMARY KEY CHECK (integration_key = 'central'),
  google_account_email TEXT NOT NULL COLLATE NOCASE,
  refresh_token_ciphertext TEXT NOT NULL,
  encryption_key_version TEXT NOT NULL,
  granted_scopes_json TEXT NOT NULL,
  connection_status TEXT NOT NULL DEFAULT 'connected'
    CHECK (connection_status IN ('connected','reauthorization_required','disconnected')),
  connected_at TEXT NOT NULL,
  last_verified_at TEXT
);

CREATE TABLE IF NOT EXISTS tc_sessions (
  session_id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL UNIQUE REFERENCES tc_bookings(booking_id) ON DELETE RESTRICT,
  google_calendar_event_id TEXT UNIQUE,
  google_conference_id TEXT UNIQUE,
  meet_url_ciphertext TEXT,
  meet_url_key_version TEXT,
  meet_provisioning_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (meet_provisioning_status IN ('pending','success','failed')),
  session_status TEXT NOT NULL DEFAULT 'provisioning'
    CHECK (session_status IN ('provisioning','confirmed','in_progress','completed','cancelled','no_show','failed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (meet_provisioning_status = 'success' AND meet_url_ciphertext IS NOT NULL AND meet_url_key_version IS NOT NULL AND google_calendar_event_id IS NOT NULL)
    OR meet_provisioning_status <> 'success'
  )
);

CREATE TABLE IF NOT EXISTS tc_consents (
  consent_id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES tc_client_links(client_id) ON DELETE RESTRICT,
  consent_type TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  consent_status TEXT NOT NULL CHECK (consent_status IN ('granted','withdrawn')),
  recorded_at TEXT NOT NULL,
  withdrawn_at TEXT,
  recorded_by_user_id TEXT REFERENCES tc_users(user_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_tc_consents_client_type
  ON tc_consents(client_id, consent_type, recorded_at);

-- Store event codes and non-sensitive metadata only; never put clinical note contents or tokens here.
CREATE TABLE IF NOT EXISTS tc_audit_logs (
  audit_id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  client_id TEXT REFERENCES tc_client_links(client_id) ON DELETE RESTRICT,
  event_code TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tc_audit_client_time
  ON tc_audit_logs(client_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_tc_audit_actor_time
  ON tc_audit_logs(actor_user_id, occurred_at);

CREATE TABLE IF NOT EXISTS tc_api_idempotency (
  idempotency_key TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  operation_code TEXT NOT NULL,
  response_reference TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  CHECK (expires_at > created_at)
);
