BEGIN;
CREATE TABLE IF NOT EXISTS suomi2050_private.decision_documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_by text NOT NULL REFERENCES suomi2050_private.members(user_id),
 created_at timestamptz NOT NULL DEFAULT now(),
 project text NOT NULL CHECK(project IN ('jarvi-suomi','kaakkois-suomi','pohjois-suomi')),
 snapshot jsonb NOT NULL,
 fingerprint text NOT NULL CHECK(fingerprint ~ '^[0-9a-f]{64}$')
);
CREATE TABLE IF NOT EXISTS suomi2050_private.decision_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 document_id uuid NOT NULL REFERENCES suomi2050_private.decision_documents(id),
 reviewer_id text NOT NULL REFERENCES suomi2050_private.members(user_id),
 reviewer_email text NOT NULL,
 reviewer_role text NOT NULL CHECK(reviewer_role IN ('expert','admin')),
 choice text NOT NULL CHECK(choice IN ('support','revise','oppose','withdraw')),
 note text NOT NULL CHECK(char_length(note)<=2000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS decision_reviews_document_idx ON suomi2050_private.decision_reviews(document_id,created_at);
REVOKE ALL ON suomi2050_private.decision_documents,suomi2050_private.decision_reviews FROM PUBLIC;
COMMIT;
