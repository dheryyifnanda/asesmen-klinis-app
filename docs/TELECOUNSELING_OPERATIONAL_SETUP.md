# Telekonseling Operational Setup

## Current scope

The standalone portal is available at `/telecounseling.html`. It is a separate feature surface from the client journal. It uses the existing opaque client ID and the current share-link/device-claim mechanism; it does not copy journal entries, questionnaire answers, assessment scores, or clinical notes from `ASESMEN_KV`.

Roles:
- `system_admin`: manages counselor accounts, assignments and the central Google connection. This role does not receive clinical-note read access.
- `counselor`: manages their profile and weekly availability, sees bookings only for clients assigned to them as the active primary counselor, approves/rejects those bookings, and accesses their own encrypted session notes.
- `client`: enters through the existing client share link, claims the current device, grants telecounseling consent, requests a slot, and sees the resulting Meet link after approval.

## Migrations

Apply in order:
1. `migrations/0001_telecounseling_foundation.sql`
2. `migrations/0002_telecounseling_operational.sql`

The dedicated staging D1 database is `asesmen-klinis-telecounseling-staging` (APAC). Both migrations have been applied there. The staging database currently contains schema/role seed data only; no users, client links, bookings, sessions or notes have been created.

Do not apply these migrations to the production database until the production D1 resource has been created, the top-level `TELECOUNSELING_DB` binding has been added to `wrangler.toml`, and the release has been approved.

## Required Worker Secrets

Set these as Cloudflare Worker Secrets, never as plain `[vars]`, GitHub files, or browser JavaScript:

| Secret | Purpose |
|---|---|
| `TC_ADMIN_EMAIL` | Exact one-time bootstrap email: `denyarifinmartyonns@gmail.com` |
| `TC_ADMIN_BOOTSTRAP_TOKEN_HASH` | Hex SHA-256 hash of a high-entropy, one-time bootstrap token |
| `TC_ENCRYPTION_KEY` | Base64-encoded 32-byte AES-256-GCM key |
| `TC_ENCRYPTION_KEY_VERSION` | Key version label, initially `v1` |
| `GOOGLE_CLIENT_ID` | OAuth 2.0 client ID |
| `GOOGLE_CLIENT_SECRET` | OAuth 2.0 client secret |
| `TC_GOOGLE_CENTRAL_EMAIL` | Exact Google account that owns Calendar events and Meet rooms |
| `TC_GOOGLE_REDIRECT_URI` | Exact OAuth callback URI `https://<host>/api/telecounseling/google/callback` |

The connected Cloudflare account identity currently matches the intended administrator email. This is not a substitute for application bootstrap-token verification; the admin account remains uncreated until the bootstrap secret is installed and the token is supplied once through the activation form.

The central Google account is a separate setting. It must be selected/confirmed and the OAuth consent screen and redirect URI must be configured in Google Cloud before OAuth can complete. The integration requests OpenID identity and Calendar event scopes; the callback verifies the returned Google identity against `TC_GOOGLE_CENTRAL_EMAIL`.

## Invite delivery

The first version creates a seven-day, single-use counselor invitation and returns the URL in the authenticated administrator screen. Share the URL only with the intended counselor using a secure channel. Automated email delivery is intentionally not configured in this first rollout; no external email provider or sender identity has been selected.

## Session note protection

Session note JSON (SOAP, intervention and follow-up sections) is encrypted with AES-256-GCM before storage. The database stores ciphertext and key version, plus encrypted prior revisions. The current active primary counselor is checked on every note read/write. Finalized notes are immutable through the API. The administrator role does not expose note-read routes.

## Booking rules

- Client booking is blocked unless the latest telecounseling consent record is `granted`.
- Requests must fall within the counselor's currently active weekly schedule and within the next 30 days.
- A counselor approves/rejects/cancels only bookings belonging to their active primary assignment.
- Clients can cancel their own pending/confirmed booking; confirmed Google Calendar events are deleted first. If Google Calendar cancellation fails, the booking remains unchanged.
- Calendar events use a generic title/description and do not contain clinical notes or questionnaire details.
- Meet URLs and refresh tokens are stored as ciphertext. Meet URLs are returned only to the authorized client share-link holder and the active assigned counselor.

## Validation

`tests/test_telecounseling_schema.py` tests the base access model.
`tests/test_telecounseling_operational.py` tests operational tables, one-time invite acceptance, active primary-counselor note access, final-note immutability, booking cancellation, and absence of plaintext note columns.
The GitHub Actions workflow `telecounseling-validation.yml` runs all matching Python tests and syntax checks on the Worker and browser modules.

## Release gates still required

The production D1 resource and its binding are configured in the repository; production schema migrations are applied and migration history is recorded. No end-user records have been created. Before enabling real usage:
1. Set the Worker Secrets above.
2. Confirm the central Google account email and finish OAuth client registration/consent screen.
3. Activate the one-time administrator account and verify login.
4. Test with synthetic client IDs and test counselor accounts in a preview environment, including booking/approval/cancellation, calendar event creation/deletion, Meet URL retrieval, note encryption and role-based denial.
5. Configure and test rescheduling, automated invitations/reminders, then obtain release approval before the production rollout.
