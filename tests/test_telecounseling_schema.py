import pathlib
import sqlite3
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]
MIGRATION = ROOT / "migrations" / "0001_telecounseling_foundation.sql"


class TelecounselingSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schema = MIGRATION.read_text(encoding="utf-8")

    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.executescript(self.schema)
        self.db.execute(
            "INSERT INTO tc_users(user_id,email,display_name,account_status,created_at,updated_at) VALUES (?,?,?,?,?,?)",
            ("counselor-a", "a@example.test", "Counselor A", "active", "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z"),
        )
        self.db.execute(
            "INSERT INTO tc_users(user_id,email,display_name,account_status,created_at,updated_at) VALUES (?,?,?,?,?,?)",
            ("counselor-b", "b@example.test", "Counselor B", "active", "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z"),
        )
        for user_id in ("counselor-a", "counselor-b"):
            self.db.execute(
                "INSERT INTO tc_user_roles(user_id,role_code,granted_at) VALUES (?,?,?)",
                (user_id, "counselor", "2026-01-01T00:00:00Z"),
            )
        self.db.execute(
            "INSERT INTO tc_client_links(client_id,linked_at) VALUES (?,?)",
            ("client-001", "2026-01-01T00:00:00Z"),
        )
        self.db.execute(
            """INSERT INTO tc_client_assignments
               (assignment_id,client_id,counselor_user_id,assigned_by,assigned_at)
               VALUES (?,?,?,?,?)""",
            ("assignment-a", "client-001", "counselor-a", "counselor-a", "2026-01-01T00:00:00Z"),
        )
        self.db.commit()

    def tearDown(self):
        self.db.close()

    def add_booking(self, booking_id="booking-001", counselor="counselor-a", client="client-001"):
        self.db.execute(
            """INSERT INTO tc_bookings
               (booking_id,client_id,counselor_user_id,requested_start_utc,requested_end_utc,
                timezone,consultation_type,requested_at,idempotency_key)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (booking_id, client, counselor, "2026-12-20T02:00:00Z", "2026-12-20T03:00:00Z",
             "Asia/Jakarta", "initial_consultation", "2026-12-12T00:00:00Z", "idem-" + booking_id),
        )
        self.db.commit()

    def test_migration_applies_cleanly(self):
        tables = {
            row[0] for row in self.db.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            )
        }
        self.assertIn("tc_users", tables)
        self.assertIn("tc_client_assignments", tables)
        self.assertIn("tc_bookings", tables)
        self.assertIn("tc_sessions", tables)

    def test_only_one_active_primary_assignment_per_client(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                """INSERT INTO tc_client_assignments
                   (assignment_id,client_id,counselor_user_id,assigned_by,assigned_at)
                   VALUES (?,?,?,?,?)""",
                ("assignment-b", "client-001", "counselor-b", "counselor-b", "2026-01-02T00:00:00Z"),
            )

    def test_assignment_requires_active_counselor_role(self):
        self.db.execute(
            """INSERT INTO tc_users(user_id,email,display_name,account_status,created_at,updated_at)
               VALUES (?,?,?,?,?,?)""",
            ("ordinary-user", "ordinary@example.test", "Ordinary User", "active",
             "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z"),
        )
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                """INSERT INTO tc_client_assignments
                   (assignment_id,client_id,counselor_user_id,assigned_by,assigned_at)
                   VALUES (?,?,?,?,?)""",
                ("assignment-invalid", "client-001", "ordinary-user", "ordinary-user", "2026-01-02T00:00:00Z"),
            )

    def test_booking_requires_current_primary_counselor(self):
        self.db.execute(
            "INSERT INTO tc_client_links(client_id,linked_at) VALUES (?,?)",
            ("client-unassigned", "2026-01-01T00:00:00Z"),
        )
        with self.assertRaises(sqlite3.IntegrityError):
            self.add_booking("booking-unassigned", "counselor-a", "client-unassigned")

    def test_only_assigned_counselor_can_approve(self):
        self.add_booking()
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                """UPDATE tc_bookings
                   SET booking_status='approved', approved_by='counselor-b',
                       decided_at='2026-12-12T00:01:00Z'
                   WHERE booking_id='booking-001'"""
            )
        self.db.execute(
            """UPDATE tc_bookings
               SET booking_status='approved', approved_by='counselor-a',
                   decided_at='2026-12-12T00:01:00Z'
               WHERE booking_id='booking-001'"""
        )
        self.db.commit()

    def test_handover_keeps_old_booking_history_completable(self):
        self.add_booking()
        self.db.execute(
            """UPDATE tc_bookings
               SET booking_status='approved', approved_by='counselor-a',
                   decided_at='2026-12-12T00:01:00Z'
               WHERE booking_id='booking-001'"""
        )
        self.db.execute(
            """UPDATE tc_client_assignments
               SET assignment_status='ended', ended_at='2026-12-13T00:00:00Z'
               WHERE assignment_id='assignment-a'"""
        )
        self.db.execute(
            """INSERT INTO tc_client_assignments
               (assignment_id,client_id,counselor_user_id,assigned_by,assigned_at)
               VALUES (?,?,?,?,?)""",
            ("assignment-b", "client-001", "counselor-b", "counselor-b", "2026-12-13T00:00:00Z"),
        )
        self.db.execute(
            "UPDATE tc_bookings SET booking_status='completed' WHERE booking_id='booking-001'"
        )
        self.db.commit()

    def test_sensitive_request_and_meet_url_columns_are_ciphertext(self):
        booking_columns = {
            row[1] for row in self.db.execute("PRAGMA table_info(tc_bookings)")
        }
        session_columns = {
            row[1] for row in self.db.execute("PRAGMA table_info(tc_sessions)")
        }
        self.assertIn("client_request_ciphertext", booking_columns)
        self.assertNotIn("client_message", booking_columns)
        self.assertIn("meet_url_ciphertext", session_columns)
        self.assertNotIn("meet_url", session_columns)

    def test_successful_meet_requires_encrypted_url_and_calendar_event(self):
        self.add_booking()
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                """INSERT INTO tc_sessions
                   (session_id,booking_id,meet_provisioning_status,session_status,created_at,updated_at)
                   VALUES (?,?,?,?,?,?)""",
                ("session-001", "booking-001", "success", "confirmed",
                 "2026-12-12T00:00:00Z", "2026-12-12T00:00:00Z"),
            )


if __name__ == "__main__":
    unittest.main()
