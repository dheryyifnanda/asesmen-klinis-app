import pathlib
import sqlite3
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
MIGRATIONS = [
    ROOT / "migrations" / "0001_telecounseling_foundation.sql",
    ROOT / "migrations" / "0002_telecounseling_operational.sql",
]


class TelecounselingOperationalTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        for migration in MIGRATIONS:
            self.db.executescript(migration.read_text(encoding="utf-8"))
        now = "2026-12-12T00:00:00Z"
        for uid, email in (("counselor-a", "a@example.test"), ("counselor-b", "b@example.test")):
            self.db.execute(
                "INSERT INTO tc_users(user_id,email,display_name,account_status,created_at,updated_at) VALUES (?,?,?,'active',?,?)",
                (uid, email, uid, now, now),
            )
            self.db.execute(
                "INSERT INTO tc_user_roles(user_id,role_code,granted_at) VALUES (?,'counselor',?)",
                (uid, now),
            )
        self.db.execute("INSERT INTO tc_client_links(client_id,linked_at) VALUES ('client-001',?)", (now,))
        self.db.execute(
            "INSERT INTO tc_client_assignments(assignment_id,client_id,counselor_user_id,assigned_by,assigned_at) VALUES ('assignment-a','client-001','counselor-a','counselor-a',?)",
            (now,),
        )
        self.db.commit()

    def tearDown(self):
        self.db.close()

    def add_confirmed_session(self):
        now = "2026-12-12T00:01:00Z"
        self.db.execute(
            """INSERT INTO tc_bookings
               (booking_id,client_id,counselor_user_id,requested_start_utc,requested_end_utc,
                timezone,consultation_type,booking_status,requested_at,approved_by,decided_at,idempotency_key)
               VALUES ('booking-001','client-001','counselor-a','2026-12-20T02:00:00Z',
                '2026-12-20T03:00:00Z','Asia/Jakarta','follow_up','confirmed',?,
                'counselor-a',?,'idem-001')""",
            (now, now),
        )
        self.db.execute(
            """INSERT INTO tc_sessions
               (session_id,booking_id,google_calendar_event_id,google_conference_id,meet_url_ciphertext,
                meet_url_key_version,meet_provisioning_status,session_status,created_at,updated_at)
               VALUES ('session-001','booking-001','event-001','conference-001','ciphertext',
                'v1','success','confirmed',?,?)""",
            (now, now),
        )
        self.db.commit()

    def test_operational_tables_exist(self):
        names = {row[0] for row in self.db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        for name in ("tc_bootstrap_state", "tc_login_attempts", "tc_oauth_states",
                     "tc_session_notes", "tc_session_note_revisions", "tc_invitation_acceptances"):
            self.assertIn(name, names)

    def test_invitation_acceptance_is_single_use(self):
        now = "2026-12-12T00:00:00Z"
        self.db.execute(
            """INSERT INTO tc_invitations
               (invitation_id,email,intended_role,token_hash,invited_by,created_at,expires_at)
               VALUES ('invite-001','new@example.test','counselor',?,'counselor-a',?,'2026-12-20T00:00:00Z')""",
            ("a" * 64, now),
        )
        self.db.execute(
            "INSERT INTO tc_invitation_acceptances(invitation_id,user_id,accepted_at) VALUES ('invite-001','counselor-a',?)",
            (now,),
        )
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO tc_invitation_acceptances(invitation_id,user_id,accepted_at) VALUES ('invite-001','counselor-b',?)",
                (now,),
            )

    def test_session_note_requires_active_primary_counselor(self):
        self.add_confirmed_session()
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                """INSERT INTO tc_session_notes
                   (note_id,session_id,booking_id,client_id,assignment_id,counselor_user_id,
                    note_ciphertext,encryption_key_version,note_status,revision,created_at,updated_at)
                   VALUES ('note-invalid','session-001','booking-001','client-001',
                    'assignment-a','counselor-b','ciphertext','v1','draft',1,?,?)""",
                ("2026-12-12T00:02:00Z", "2026-12-12T00:02:00Z"),
            )

    def test_final_session_note_is_immutable(self):
        self.add_confirmed_session()
        now = "2026-12-12T00:02:00Z"
        self.db.execute(
            """INSERT INTO tc_session_notes
               (note_id,session_id,booking_id,client_id,assignment_id,counselor_user_id,
                note_ciphertext,encryption_key_version,note_status,revision,created_at,updated_at,finalized_at)
               VALUES ('note-001','session-001','booking-001','client-001',
                'assignment-a','counselor-a','ciphertext','v1','final',1,?,?,?)""",
            (now, now, now),
        )
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE tc_session_notes SET note_ciphertext='plain' WHERE note_id='note-001'")

    def test_booking_and_session_can_be_cancelled_without_deleting_history(self):
        self.add_confirmed_session()
        self.db.execute(
            """UPDATE tc_bookings SET booking_status='cancelled',
               decision_reason_code='cancelled_by_client' WHERE booking_id='booking-001'"""
        )
        self.db.execute(
            """UPDATE tc_sessions SET session_status='cancelled'
               WHERE session_id='session-001'"""
        )
        booking = self.db.execute(
            "SELECT booking_status FROM tc_bookings WHERE booking_id='booking-001'"
        ).fetchone()
        session = self.db.execute(
            "SELECT session_status FROM tc_sessions WHERE session_id='session-001'"
        ).fetchone()
        self.assertEqual(booking[0], "cancelled")
        self.assertEqual(session[0], "cancelled")
        self.assertEqual(
            self.db.execute("SELECT COUNT(*) FROM tc_bookings").fetchone()[0], 1
        )

    def test_note_storage_does_not_expose_plaintext_column(self):
        columns = {row[1] for row in self.db.execute("PRAGMA table_info(tc_session_notes)")}
        self.assertIn("note_ciphertext", columns)
        self.assertNotIn("soap_text", columns)
        self.assertNotIn("note_content", columns)


if __name__ == "__main__":
    unittest.main()
