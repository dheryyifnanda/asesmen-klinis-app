PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS telehealth_sessions (
  session_id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  client_name TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('video','audio')) DEFAULT 'video',
  status TEXT NOT NULL CHECK (status IN ('scheduled','active','ended')) DEFAULT 'active',
  schedule_text TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  ended_at TEXT,
  join_token_hash TEXT,
  join_expires_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_telehealth_sessions_client
  ON telehealth_sessions(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_telehealth_sessions_status
  ON telehealth_sessions(status, created_at DESC);

CREATE TABLE IF NOT EXISTS telehealth_signals (
  signal_id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('counselor','client')),
  signal_type TEXT NOT NULL CHECK (signal_type IN ('offer','answer','candidate','bye')),
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (session_id) REFERENCES telehealth_sessions(session_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_telehealth_signals_session
  ON telehealth_signals(session_id, signal_id);

CREATE TABLE IF NOT EXISTS clinical_notes (
  session_id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'quick' CHECK (format IN ('quick','soap','dap')),
  session_focus TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  mental_status TEXT NOT NULL DEFAULT '',
  journal_assessment_ref TEXT NOT NULL DEFAULT '',
  interventions_used TEXT NOT NULL DEFAULT '',
  risk_status TEXT NOT NULL DEFAULT 'low' CHECK (risk_status IN ('low','moderate','high')),
  risk_notes TEXT NOT NULL DEFAULT '',
  follow_up_homework TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  locked INTEGER NOT NULL DEFAULT 0 CHECK (locked IN (0,1)),
  updated_at TEXT NOT NULL,
  locked_at TEXT,
  locked_by TEXT,
  FOREIGN KEY (session_id) REFERENCES telehealth_sessions(session_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_clinical_notes_client
  ON clinical_notes(client_id, updated_at DESC);
