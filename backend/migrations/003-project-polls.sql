BEGIN;
CREATE TABLE IF NOT EXISTS suomi2050_private.project_votes (
 question_id text NOT NULL CHECK (question_id ~ '^(etela-kymenlaakso|etela-savo|oulu-kemi)-[1-3]$'),
 user_id text NOT NULL REFERENCES suomi2050_private.members(user_id),
 choice text NOT NULL CHECK(choice IN ('support','oppose','abstain')),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(question_id,user_id)
);
CREATE TABLE IF NOT EXISTS suomi2050_private.project_comments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 question_id text NOT NULL CHECK (question_id ~ '^(etela-kymenlaakso|etela-savo|oulu-kemi)-[1-3]$'),
 user_id text NOT NULL REFERENCES suomi2050_private.members(user_id),
 body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 4000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS project_comments_question_created ON suomi2050_private.project_comments(question_id,created_at DESC);
CREATE TABLE IF NOT EXISTS suomi2050_private.interests (
 user_id text PRIMARY KEY REFERENCES suomi2050_private.members(user_id),
 body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 4000),
 updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON ALL TABLES IN SCHEMA suomi2050_private FROM PUBLIC;
COMMIT;
