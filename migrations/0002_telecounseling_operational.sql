-- Operational layer for Telekonseling: verified administrator bootstrap, counselor notes, OAuth state and login throttling.
-- Additive only. Existing assessment and journaling KV records are not read or modified by this migration.

CREATE TABLE IF NOT EXISTS tc_bootstrap_state (
  singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
  admin_user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  verified_email TEXT NOT NULL COLLATE NOCASE,
  token_fingerprint TEXT NOT NULL,
  completed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tc_login_attempts (
  identity_hash TEXT PRIMARY KEY,
  failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  window_started_at TEXT NOT NULL,
  locked_until TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tc_oauth_states (
  state_hash TEXT PRIMARY KEY,
  created_by_user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_tc_oauth_states_expiry ON tc_oauth_states(expires_at);

-- Session notes are encrypted application payloads; administrator accounts cannot read these rows through the API.
CREATE TABLE IF NOT EXISTS tc_session_notes (
  note_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE REFERENCES tc_sessions(session_id) ON DELETE RESTRICT,
  booking_id TEXT NOT NULL REFERENCES tc_bookings(booking_id) ON DELETE RESTRICT,
  client_id TEXT NOT NULL REFERENCES tc_client_links(client_id) ON DELETE RESTRICT,
  assignment_id TEXT NOT NULL REFERENCES tc_client_assignments(assignment_id) ON DELETE RESTRICT,
  counselor_user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  note_ciphertext TEXT NOT NULL,
  encryption_key_version TEXT NOT NULL,
  note_status TEXT NOT NULL DEFAULT 'draft' CHECK (note_status IN ('draft','final')),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  finalized_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_tc_session_notes_counselor ON tc_session_notes(counselor_user_id, updated_at);

CREATE TABLE IF NOT EXISTS tc_session_note_revisions (
  revision_id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL REFERENCES tc_session_notes(note_id) ON DELETE RESTRICT,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  note_ciphertext TEXT NOT NULL,
  encryption_key_version TEXT NOT NULL,
  saved_by_user_id TEXT NOT NULL REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  saved_at TEXT NOT NULL,
  UNIQUE(note_id, revision)
);

CREATE TRIGGER IF NOT EXISTS trg_tc_note_insert_requires_active_assignment
BEFORE INSERT ON tc_session_notes
WHEN NOT EXISTS (
  SELECT 1 FROM tc_client_assignments a
  JOIN tc_users u ON u.user_id = a.counselor_user_id
  JOIN tc_user_roles r ON r.user_id = u.user_id
  WHERE a.assignment_id = NEW.assignment_id
    AND a.client_id = NEW.client_id
    AND a.counselor_user_id = NEW.counselor_user_id
    AND a.assignment_status = 'active'
    AND u.account_status = 'active'
    AND r.role_code = 'counselor'
)
BEGIN
  SELECT RAISE(ABORT, 'active_primary_counselor_required_for_session_note');
END;

CREATE TRIGGER IF NOT EXISTS trg_tc_note_update_requires_active_assignment
BEFORE UPDATE OF client_id, assignment_id, counselor_user_id ON tc_session_notes
WHEN NOT EXISTS (
  SELECT 1 FROM tc_client_assignments a
  JOIN tc_users u ON u.user_id = a.counselor_user_id
  JOIN tc_user_roles r ON r.user_id = u.user_id
  WHERE a.assignment_id = NEW.assignment_id
    AND a.client_id = NEW.client_id
    AND a.counselor_user_id = NEW.counselor_user_id
    AND a.assignment_status = 'active'
    AND u.account_status = 'active'
    AND r.role_code = 'counselor'
)
BEGIN
  SELECT RAISE(ABORT, 'active_primary_counselor_required_for_session_note');
END;

CREATE TRIGGER IF NOT EXISTS trg_tc_final_note_immutable
BEFORE UPDATE ON tc_session_notes
WHEN OLD.note_status = 'final'
BEGIN
  SELECT RAISE(ABORT, 'final_session_note_is_immutable');
END;

-- A unique reservation makes invitation acceptance one-time even under simultaneous requests.
CREATE TABLE IF NOT EXISTS tc_invitation_acceptances (
  invitation_id TEXT PRIMARY KEY REFERENCES tc_invitations(invitation_id) ON DELETE RESTRICT,
  user_id TEXT NOT NULL UNIQUE REFERENCES tc_users(user_id) ON DELETE RESTRICT,
  accepted_at TEXT NOT NULL
);
