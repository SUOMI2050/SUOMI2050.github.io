BEGIN;
CREATE TABLE IF NOT EXISTS suomi2050_private.editorial_proposals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 section_id text NOT NULL REFERENCES suomi2050_private.preparation_sections(id),
 base_version integer NOT NULL,
 base_fields jsonb NOT NULL,
 author_id text NOT NULL REFERENCES suomi2050_private.members(user_id),
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 160),
 target text NOT NULL CHECK(char_length(target) BETWEEN 1 AND 500),
 change_text text NOT NULL CHECK(char_length(change_text) BETWEEN 1 AND 12000),
 rationale text NOT NULL CHECK(char_length(rationale) BETWEEN 1 AND 4000),
 sources text NOT NULL CHECK(char_length(sources)<=4000),
 state text NOT NULL DEFAULT 'review' CHECK(state IN ('review','approved','rejected','handoff','completed')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS suomi2050_private.editorial_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 proposal_id uuid NOT NULL REFERENCES suomi2050_private.editorial_proposals(id),
 actor_id text NOT NULL REFERENCES suomi2050_private.members(user_id),
 actor_role text NOT NULL CHECK(actor_role IN ('expert','admin')),
 action text NOT NULL CHECK(action IN ('approved','rejected','handoff','completed')),
 note text NOT NULL CHECK(char_length(note) BETWEEN 1 AND 4000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS editorial_event_proposal_idx ON suomi2050_private.editorial_events(proposal_id,created_at);
REVOKE ALL ON suomi2050_private.editorial_proposals,suomi2050_private.editorial_events FROM PUBLIC;
COMMIT;
