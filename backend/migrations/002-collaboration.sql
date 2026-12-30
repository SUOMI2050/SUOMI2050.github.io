BEGIN;
ALTER TABLE suomi2050_private.drafts ADD COLUMN IF NOT EXISTS approved boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS suomi2050_private.comments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),draft_id uuid NOT NULL REFERENCES suomi2050_private.drafts(id),author_id text NOT NULL REFERENCES suomi2050_private.members(user_id),body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 4000),created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS suomi2050_private.votes (
 draft_id uuid NOT NULL REFERENCES suomi2050_private.drafts(id),user_id text NOT NULL REFERENCES suomi2050_private.members(user_id),choice text NOT NULL CHECK(choice IN ('support','oppose','abstain')),PRIMARY KEY(draft_id,user_id)
);
CREATE TABLE IF NOT EXISTS suomi2050_private.files (
 id uuid PRIMARY KEY,object_key text UNIQUE NOT NULL,title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 160),uploaded_by text NOT NULL REFERENCES suomi2050_private.members(user_id),size_bytes integer NOT NULL CHECK(size_bytes BETWEEN 1 AND 10485760),created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS comments_draft_created_idx ON suomi2050_private.comments (draft_id,created_at DESC);
REVOKE ALL ON ALL TABLES IN SCHEMA suomi2050_private FROM PUBLIC;
COMMIT;
