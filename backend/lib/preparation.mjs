// Preparation workflow. Progress is authenticated; only explicitly published summaries are public.
const keys=['goal','basis','questions','evaluation','sources','summary'];
const validId=id=>typeof id==='string'&&/^(KS|JS|PS)-V(0[1-9]|1[0-2])$/.test(id);
const validVersion=v=>Number.isSafeInteger(v)&&v>0;
const validText=(v,max=4000)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const response=(body,status=200)=>({body,status});
export async function preparationProgress(sql){
 return sql`SELECT id,project,number,title,january,state,published_summary,published_at FROM suomi2050_private.preparation_sections ORDER BY project,number`;
}
export async function publishedSections(sql){
 return sql`SELECT id,project,title,published_summary,published_at FROM suomi2050_private.preparation_sections WHERE published_at IS NOT NULL AND length(btrim(published_summary))>0 ORDER BY project,number`;
}
export async function preparationRoute(sql,member,request,url,readJSON){
 const path=url.pathname.replace(/\/$/,'');
 if(path==='/api/preparation'&&request.method==='GET'){
  const sections=await sql`SELECT id,project,number,title,task,january,workpackages,state,fields,version,responsible_id IS NOT NULL AS assigned,responsible_id=${member.user_id} AS is_responsible,CASE WHEN ${member.role==='admin'} THEN responsible_id ELSE NULL END AS responsible_id,published_at FROM suomi2050_private.preparation_sections ORDER BY project,number`;
  return response({sections});
 }
 if(path==='/api/preparation/feedback'&&request.method==='GET'){
  const id=url.searchParams.get('id');if(!validId(id))return response({error:'Invalid section'},400);
  const notes=await sql`SELECT n.body,n.created_at,m.role FROM suomi2050_private.section_notes n JOIN suomi2050_private.members m ON m.user_id=n.author_id WHERE section_id=${id} ORDER BY n.created_at DESC LIMIT 100`;
  const reviews=await sql`SELECT r.version,r.verdict,r.body,r.created_at FROM suomi2050_private.section_reviews r WHERE section_id=${id} ORDER BY created_at DESC LIMIT 100`;
  return response({notes,reviews});
 }
 if(request.method!=='POST'||!path.startsWith('/api/preparation/'))return null;
 const b=await readJSON(request,65000);if(!validId(b.id))return response({error:'Invalid section'},400);
 if(path.endsWith('/note')){
  if(!validText(b.body))return response({error:'Invalid note'},400);
  const [note]=await sql`INSERT INTO suomi2050_private.section_notes(section_id,author_id,body) VALUES (${b.id},${member.user_id},${b.body.trim()}) RETURNING id`;
  return response({note},201);
 }
 if(!validVersion(b.version))return response({error:'Invalid version'},400);
 let changed;
 if(path.endsWith('/assign')){
  if(member.role!=='admin')return response({error:'Administrator required'},403);
  if(b.userId!==null&&(typeof b.userId!=='string'||!b.userId||b.userId.length>200||b.consent!==true))return response({error:'Consent required'},400);
  [changed]=await sql`UPDATE suomi2050_private.preparation_sections SET responsible_id=${b.userId},updated_at=now() WHERE id=${b.id} AND version=${b.version} AND (${b.userId}::text IS NULL OR EXISTS (SELECT 1 FROM suomi2050_private.members WHERE user_id=${b.userId} AND role IN ('influencer','admin'))) RETURNING id`;
 }else if(path.endsWith('/save')){
  if(!b.fields||keys.some(k=>typeof b.fields[k]!=='string'||b.fields[k].length>8000))return response({error:'Invalid fields'},400);
  const fields=Object.fromEntries(keys.map(k=>[k,b.fields[k].trim()]));
  const submit=b.submit===true;
  if(submit&&keys.some(k=>!fields[k]))return response({error:'All fields and public summary required'},400);
  [changed]=await sql`UPDATE suomi2050_private.preparation_sections SET fields=${JSON.stringify(fields)}::jsonb,version=version+1,editor_id=${member.user_id},state=${submit?'review':'preparing'},updated_at=now() WHERE id=${b.id} AND version=${b.version} AND (${member.role==='admin'} OR (responsible_id=${member.user_id} AND ${member.role==='influencer'})) RETURNING id`;
 }else if(path.endsWith('/review')){
  if(member.role!=='expert')return response({error:'Expert required'},403);
  if(!['ready','revise'].includes(b.verdict)||!validText(b.body))return response({error:'Invalid review'},400);
  // Lock/update the exact version and record the assessment in the same statement.
  [changed]=await sql`WITH reviewed AS (
    UPDATE suomi2050_private.preparation_sections SET state=CASE WHEN ${b.verdict}='revise' THEN 'preparing' ELSE state END,updated_at=now()
    WHERE id=${b.id} AND version=${b.version} AND state='review' AND editor_id IS DISTINCT FROM ${member.user_id} RETURNING id,version
  ) INSERT INTO suomi2050_private.section_reviews(section_id,version,reviewer_id,verdict,body)
    SELECT id,version,${member.user_id},${b.verdict},${b.body.trim()} FROM reviewed
    ON CONFLICT(section_id,version,reviewer_id) DO UPDATE SET verdict=EXCLUDED.verdict,body=EXCLUDED.body,created_at=now() RETURNING section_id AS id`;
 }else if(path.endsWith('/publish')){
  if(member.role!=='admin')return response({error:'Administrator required'},403);
  [changed]=await sql`UPDATE suomi2050_private.preparation_sections s SET state='published',published_summary=fields->>'summary',published_at=now(),updated_at=now()
    WHERE id=${b.id} AND version=${b.version} AND state='review' AND length(btrim(fields->>'summary'))>0
      AND EXISTS(SELECT 1 FROM suomi2050_private.section_reviews r JOIN suomi2050_private.members m ON m.user_id=r.reviewer_id WHERE r.section_id=s.id AND r.version=s.version AND r.verdict='ready' AND m.role='expert')
      AND NOT EXISTS(SELECT 1 FROM suomi2050_private.section_reviews r WHERE r.section_id=s.id AND r.version=s.version AND r.verdict='revise')
    RETURNING id`;
 }else return null;
 return changed?response({saved:true}):response({error:'Permission, state or version conflict'},409);
}
