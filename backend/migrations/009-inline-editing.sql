-- Julkisten sivujen tekstilohkojen muutosehdotukset (WYSIWYG-ehdotustila) ja GitHub-muutospyynnöt.
-- Idempotentti: ajetaan jokaisessa julkaisussa.
BEGIN;
ALTER TABLE suomi2050_private.editorial_proposals ALTER COLUMN section_id DROP NOT NULL;
ALTER TABLE suomi2050_private.editorial_proposals ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'free';
ALTER TABLE suomi2050_private.editorial_proposals ADD COLUMN IF NOT EXISTS page text;
ALTER TABLE suomi2050_private.editorial_proposals ADD COLUMN IF NOT EXISTS block_id text;
ALTER TABLE suomi2050_private.editorial_proposals ADD COLUMN IF NOT EXISTS before_html text;
ALTER TABLE suomi2050_private.editorial_proposals ADD COLUMN IF NOT EXISTS after_html text;
ALTER TABLE suomi2050_private.editorial_proposals ADD COLUMN IF NOT EXISTS pr_number integer;
ALTER TABLE suomi2050_private.editorial_proposals ADD COLUMN IF NOT EXISTS pr_url text;
ALTER TABLE suomi2050_private.editorial_proposals DROP CONSTRAINT IF EXISTS editorial_proposals_kind_check;
ALTER TABLE suomi2050_private.editorial_proposals ADD CONSTRAINT editorial_proposals_kind_check CHECK(
 (kind='free' AND section_id IS NOT NULL) OR
 (kind='block' AND page ~ '^(index\.html|karkihankkeet/([a-z0-9-]+/)*[a-z0-9][a-z0-9.-]*\.html)$' AND page NOT LIKE '%..%'
  AND block_id ~ '^e[a-z0-9]{6,10}$' AND before_html IS NOT NULL AND char_length(after_html) BETWEEN 1 AND 6000));
ALTER TABLE suomi2050_private.editorial_proposals DROP CONSTRAINT IF EXISTS editorial_proposals_pr_check;
ALTER TABLE suomi2050_private.editorial_proposals ADD CONSTRAINT editorial_proposals_pr_check CHECK(pr_url IS NULL OR (pr_number>0 AND pr_url LIKE 'https://github.com/SUOMI2050/%'));
CREATE INDEX IF NOT EXISTS editorial_block_idx ON suomi2050_private.editorial_proposals(page,block_id) WHERE kind='block';
ALTER TABLE suomi2050_private.editorial_events DROP CONSTRAINT IF EXISTS editorial_events_action_check;
ALTER TABLE suomi2050_private.editorial_events ADD CONSTRAINT editorial_events_action_check CHECK(action IN ('approved','rejected','handoff','pull_request','completed'));
REVOKE ALL ON suomi2050_private.editorial_proposals,suomi2050_private.editorial_events FROM PUBLIC;
COMMIT;
