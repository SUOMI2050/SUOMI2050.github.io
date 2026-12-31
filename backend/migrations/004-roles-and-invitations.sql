-- Uudet käyttöoikeustasot: kirjautunut (member), vaikuttaja (influencer),
-- kutsuttu asiantuntija tai päättäjä (expert), ylläpitäjä (admin), suljettu (revoked).
-- Äänestys ja keskustelu eivät enää vaadi hyväksyntää. Ajetaan ensin testihaarassa.
BEGIN;
ALTER TABLE suomi2050_private.members DROP CONSTRAINT IF EXISTS members_role_check;
UPDATE suomi2050_private.members SET role='member',updated_at=now() WHERE role='pending';
UPDATE suomi2050_private.members SET role='influencer',updated_at=now() WHERE role='participant';
ALTER TABLE suomi2050_private.members ALTER COLUMN role SET DEFAULT 'member';
ALTER TABLE suomi2050_private.members ADD CONSTRAINT members_role_check CHECK(role IN ('member','influencer','expert','admin','revoked'));
-- Ennakkoon tehdyt kutsut: kutsuttu kirjautuu suoraan omalle tasolleen ensimmäisellä kirjautumisella.
CREATE TABLE IF NOT EXISTS suomi2050_private.invitations (
 email text PRIMARY KEY CHECK (email=lower(email) AND char_length(email) BETWEEN 3 AND 254 AND position('@' in email)>1),
 role text NOT NULL CHECK(role IN ('influencer','expert')),
 note text NOT NULL DEFAULT '' CHECK(char_length(note)<=200),
 invited_by text NOT NULL REFERENCES suomi2050_private.members(user_id),
 created_at timestamptz NOT NULL DEFAULT now(),
 accepted_at timestamptz
);
REVOKE ALL ON ALL TABLES IN SCHEMA suomi2050_private FROM PUBLIC;
COMMIT;
