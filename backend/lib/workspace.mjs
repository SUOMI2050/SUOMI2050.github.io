// Käyttöoikeustasot
// member     Kirjautunut: vahvistettu sähköposti. Äänestää ja keskustelee ilman hyväksyntää.
// influencer Vaikuttaja: kehittää hankkeita, lukee ja lisää luonnoksia ja PDF-aineistoja.
// expert     Asiantuntija tai päättäjä: kutsutaan ennakkoon; pääsee suoraan sisältöön ja aineistoihin.
// admin      Ylläpitäjä: käyttöoikeudet, kutsut ja luonnosten hyväksyntä.
export const ROLES=['member','influencer','expert','admin','revoked'];
export const ASSIGNABLE=['member','influencer','expert','revoked'];
export const INVITABLE=['influencer','expert'];
export const mayDiscuss=member=>['member','influencer','expert','admin'].includes(member?.role);
export const mayRead=member=>['influencer','expert','admin'].includes(member?.role);
export const mayWrite=mayRead;
const rank={member:1,influencer:2,expert:3};
export const normalEmail=v=>typeof v==='string'?v.trim().toLowerCase():'';
export const validEmail=v=>v.length>=3&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export async function membership(sql,user,adminEmail){
  const email=normalEmail(user.email);if(!user.id||!email||user.emailVerified!==true) return null;
  const admin=Boolean(adminEmail&&email===normalEmail(adminEmail));
  const [invite]=await sql`SELECT role FROM suomi2050_private.invitations WHERE email=${email}`;
  const start=admin?'admin':(invite?.role??'member');
  const [member]=await sql`INSERT INTO suomi2050_private.members(user_id,email,role) VALUES (${user.id},${email},${start}) ON CONFLICT(user_id) DO UPDATE SET email=EXCLUDED.email, role=CASE WHEN suomi2050_private.members.role='revoked' THEN 'revoked' WHEN ${admin} THEN 'admin' ELSE suomi2050_private.members.role END, updated_at=now() RETURNING user_id,email,role`;
  // Kutsu nostaa tason, mutta ei koskaan laske sitä eikä avaa suljettua tiliä.
  if(invite&&!admin&&member.role!=='revoked'&&(rank[invite.role]??0)>(rank[member.role]??0)){
    const [up]=await sql`UPDATE suomi2050_private.members SET role=${invite.role},updated_at=now() WHERE user_id=${member.user_id} AND role<>'revoked' RETURNING user_id,email,role`;if(up)Object.assign(member,up);
  }
  if(invite)await sql`UPDATE suomi2050_private.invitations SET accepted_at=COALESCE(accepted_at,now()) WHERE email=${email}`;
  return member;
}
export async function listDrafts(sql){return sql`SELECT id,title,body,created_at,updated_at,approved FROM suomi2050_private.drafts ORDER BY updated_at DESC LIMIT 100`;}
export async function createDraft(sql,member,body){if(!mayWrite(member)||typeof body?.title!=='string'||typeof body?.body!=='string')return null;const title=body.title.trim(),text=body.body.trim();if(!title||title.length>200||!text||text.length>50000)return null;const [draft]=await sql`INSERT INTO suomi2050_private.drafts(created_by,title,body) VALUES (${member.user_id},${title},${text}) RETURNING id,title,body,created_at,updated_at`;return draft;}
export async function listMembers(sql){return sql`SELECT user_id,email,role,created_at FROM suomi2050_private.members ORDER BY created_at DESC LIMIT 200`;}
export async function changeRole(sql,admin,body){if(admin?.role!=='admin'||typeof body?.userId!=='string'||body.userId===admin.user_id||!ASSIGNABLE.includes(body.role))return null;const [member]=await sql`UPDATE suomi2050_private.members SET role=${body.role},updated_at=now() WHERE user_id=${body.userId} AND role<>'admin' RETURNING user_id,email,role`;return member??null;}
export async function listInvitations(sql){return sql`SELECT email,role,note,created_at,accepted_at FROM suomi2050_private.invitations ORDER BY created_at DESC LIMIT 500`;}
export async function invite(sql,admin,body){
  if(admin?.role!=='admin')return null;const email=normalEmail(body?.email),note=typeof body?.note==='string'?body.note.trim().slice(0,200):'';
  if(!validEmail(email)||!INVITABLE.includes(body?.role))return null;
  const [row]=await sql`INSERT INTO suomi2050_private.invitations(email,role,note,invited_by) VALUES (${email},${body.role},${note},${admin.user_id}) ON CONFLICT(email) DO UPDATE SET role=EXCLUDED.role,note=EXCLUDED.note RETURNING email,role,note,created_at,accepted_at`;
  // Jo kirjautunut kutsuttu saa tason heti (ei suljetulle tilille eikä ylläpitäjälle).
  await sql`UPDATE suomi2050_private.members SET role=${body.role},updated_at=now() WHERE email=${email} AND role IN ('member','influencer') AND role<>${body.role}`;
  return row;
}
export async function revokeInvitation(sql,admin,body){if(admin?.role!=='admin')return null;const email=normalEmail(body?.email);if(!validEmail(email))return null;const [row]=await sql`DELETE FROM suomi2050_private.invitations WHERE email=${email} RETURNING email`;return row??null;}
