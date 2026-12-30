-- Apply as a migration on a test branch first; no changes to neon_auth tables.
BEGIN;
CREATE SCHEMA IF NOT EXISTS suomi2050_private;
REVOKE ALL ON SCHEMA suomi2050_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS suomi2050_private.members (
 user_id text PRIMARY KEY, email text NOT NULL, role text NOT NULL DEFAULT 'pending' CHECK(role IN ('pending','participant','expert','admin','revoked')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS suomi2050_private.drafts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_by text NOT NULL REFERENCES suomi2050_private.members(user_id),
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200), body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 50000),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
-- Store only event IDs and send state, never OTPs or email content.
CREATE TABLE IF NOT EXISTS suomi2050_private.mail_deliveries (
 event_id uuid PRIMARY KEY, status text NOT NULL CHECK(status IN ('pending','sent')), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS suomi2050_private.mail_tests (user_id text PRIMARY KEY REFERENCES suomi2050_private.members(user_id), sent_at timestamptz NOT NULL);
REVOKE ALL ON ALL TABLES IN SCHEMA suomi2050_private FROM PUBLIC;
COMMIT;
