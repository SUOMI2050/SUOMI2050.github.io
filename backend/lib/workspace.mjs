export async function membership(sql,user,adminEmail){
  const email=typeof user.email==='string'?user.email.toLowerCase():'';if(!user.id||!email||user.emailVerified!==true) return null;
  const admin=Boolean(adminEmail&&email===adminEmail.trim().toLowerCase());
  const [member]=await sql`INSERT INTO suomi2050_private.members(user_id,email,role) VALUES (${user.id},${email},${admin?'admin':'pending'}) ON CONFLICT(user_id) DO UPDATE SET email=EXCLUDED.email, role=CASE WHEN suomi2050_private.members.role='revoked' THEN 'revoked' WHEN ${admin} THEN 'admin' ELSE suomi2050_private.members.role END, updated_at=now() RETURNING user_id,email,role`;
  return member;
}
export const mayRead=member=>['participant','expert','admin'].includes(member?.role);
export const mayWrite=member=>['expert','admin'].includes(member?.role);
export async function listDrafts(sql){return sql`SELECT id,title,body,created_at,updated_at,approved FROM suomi2050_private.drafts ORDER BY updated_at DESC LIMIT 100`;}
export async function createDraft(sql,member,body){if(!mayWrite(member)||typeof body?.title!=='string'||typeof body?.body!=='string')return null;const title=body.title.trim(),text=body.body.trim();if(!title||title.length>200||!text||text.length>50000)return null;const [draft]=await sql`INSERT INTO suomi2050_private.drafts(created_by,title,body) VALUES (${member.user_id},${title},${text}) RETURNING id,title,body,created_at,updated_at`;return draft;}
export async function listMembers(sql){return sql`SELECT user_id,email,role,created_at FROM suomi2050_private.members ORDER BY created_at DESC LIMIT 200`;}
export async function changeRole(sql,admin,body){if(admin?.role!=='admin'||typeof body?.userId!=='string'||body.userId===admin.user_id||!['pending','participant','expert','revoked'].includes(body.role))return null;const [member]=await sql`UPDATE suomi2050_private.members SET role=${body.role},updated_at=now() WHERE user_id=${body.userId} AND role<>'admin' RETURNING user_id,email,role`;return member??null;}
