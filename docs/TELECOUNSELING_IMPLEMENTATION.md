# Telekonseling — implementation foundation

## Decisions locked

- Multiple counselors have individual accounts and individual profiles.
- Each client has exactly one active primary counselor at a time.
- A client handover ends the previous assignment before the next assignment is activated.
- Only the active primary counselor can approve that client's booking.
- The central organization Google account owns Calendar events and creates one unique Meet conference per confirmed session.
- Clients request appointments; counselor approval is mandatory.
- Existing assessment and journal data remain in `ASESMEN_KV`; this feature adds a separate D1 data store.
- No clinical content is copied into Google Calendar event titles/descriptions or audit metadata.
- AI remains an optional drafting assistant; the counselor reviews and authorizes clinical documentation.

## Current implementation boundary

This foundation migration creates identity, role, assignment, availability, booking, central Google integration, session, consent, audit, and idempotency tables. It deliberately does not bind a D1 database in `wrangler.toml`, because the Cloudflare D1 database must first be provisioned and its real database ID supplied. It does not change the existing single-counselor login, client journal, assessment routes, KV records, or production deployment.

## Data ownership and access rules

1. `tc_users` is the identity source for new Telekonseling users. Email is unique case-insensitively.
2. Passwords are never stored in plaintext. `tc_user_credentials` stores a salted PBKDF2-HMAC-SHA256 verifier and parameters. Runtime implementation must use Web Crypto PBKDF2 with at least 600,000 iterations, constant-time comparison, rate limiting, and generic login errors.
3. `tc_auth_sessions` stores only a hash of a high-entropy opaque session token. The browser receives only an HttpOnly, Secure, SameSite cookie.
4. `tc_user_roles` is authoritative for role checks. Do not trust a role supplied by the browser or a long-lived token without rechecking account status and role.
5. `tc_client_links` maps the existing opaque client ID. Do not duplicate client names, questionnaire responses, scores, diagnoses, or clinical notes into the new database.
6. `tc_client_assignments` has a partial unique index that allows at most one active assignment per client. A handover must close the old assignment before inserting the new active assignment. The booking triggers reject bookings without the current active counselor assignment.
7. The booking approval trigger requires `approved_by = counselor_user_id` and an active assignment. The Worker must also verify that the authenticated actor matches that counselor before attempting the write.
8. `tc_google_central_integration` stores only encrypted refresh-token ciphertext. Encryption/decryption happens in the Worker using a key held in Worker Secrets; the key itself never enters D1 or the browser. Access tokens should remain short-lived in memory.
9. Client booking requests are stored as ciphertext with an encryption-key version; do not persist free-text intake content in plaintext. Booking decisions use administrative reason codes rather than free-text clinical notes.
10. `tc_sessions` stores the Meet URL as ciphertext with a key version. Return the decrypted URL only to the assigned counselor and the matching client after Meet provisioning succeeds.
11. Audit rows contain event codes and non-sensitive metadata only. Do not log passwords, OAuth codes/tokens, Meet URLs, clinical text, diagnoses, or assessment answers.

## Booking concurrency and Google API behavior

- A booking request is not confirmed until the assigned counselor approves it.
- Before approval, the Worker must validate counselor availability and existing overlapping bookings.
- Approval must be serialized per counselor schedule (use a dedicated Durable Object keyed by counselor ID/day or an equivalent proven lock); do not reuse `CLIENT_ACCESS_LOCKS`, which protects a different workflow.
- The Worker must use a unique idempotency key for each approval/provisioning operation.
- Create the Google Calendar event using the central account and request a new Meet conference with `conferenceData.createRequest` and `conferenceDataVersion=1`.
- Treat Meet creation as asynchronous. Poll or reconcile the conference status; expose the Meet URL only after Google returns a successful conference status.
- If Google API creation fails, preserve the approved booking, mark provisioning as failed, and allow a safe retry without creating duplicate events or conferences.
- Cancellation and rescheduling must update the Google Calendar event and retain an audit trail.

## Required runtime work before production

1. Provision a dedicated Cloudflare D1 database and record its database ID.
2. Add the D1 binding and migration directory to `wrangler.toml`, including isolated preview configuration.
3. Implement and test multi-user invite/activation, login, logout, session revocation, role checks, and account suspension.
4. Migrate the existing counselor account deliberately to a named user; do not silently promote all legacy counselor sessions to system administrator.
5. Implement client linking and the single-active-primary-counselor assignment workflow.
6. Implement counselor availability, booking approval, schedule locking, Calendar/Meet provisioning, and recovery.
7. Add per-route authorization tests for client/counselor/admin boundaries and cross-counselor isolation.
8. Run existing repository validation and regression tests before any production deployment.

## Explicit non-goals for this foundation PR

- No change to production login or existing counselor cookie.
- No migration or deletion of existing KV data.
- No change to client journal or assessment instruments/scoring.
- No Google OAuth connection or real Google credentials.
- No production D1 binding or deployment.
