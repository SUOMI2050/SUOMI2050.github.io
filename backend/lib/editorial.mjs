import {isUUID} from '../functions/shared.mjs';
const result=(body,status=200)=>({body,status});
const failure=(error,status=400)=>result({error},status);
const valid=(s,max,required=true)=>typeof s==='string'&&s.length<=max&&(!required||Boolean(s.trim()));
const sectionId=s=>typeof s==='string'&&/^(JS|KS|PS)-V(0[1-9]|1[0-2])$/.test(s);
export async function editorialRoute(sql,member,request,url,readJSON){
 const path=url.pathname.replace(/\/$/,'');
 if(!['influencer','expert','admin'].includes(member.role))return failure('Development role required',403);
 if(path==='/api/editorial'&&request.method==='GET'){
  const proposals=await sql`SELECT p.id,p.section_id,s.project,s.title AS section_title,p.base_version,p.title,p.target,p.change_text,p.rationale,p.sources,p.state,p.created_at,p.updated_at,p.author_id=${member.user_id} AS own,CASE WHEN ${member.role}='admin' THEN (SELECT email FROM suomi2050_private.members WHERE user_id=p.author_id) END AS author_email,
  (SELECT coalesce(jsonb_agg(jsonb_build_object('action',e.action,'role',e.actor_role,'email',CASE WHEN ${member.role}='admin' THEN (SELECT email FROM suomi2050_private.members WHERE user_id=e.actor_id) END,'note',e.note,'at',e.created_at) ORDER BY e.created_at,e.id),'[]'::jsonb) FROM suomi2050_private.editorial_events e WHERE e.proposal_id=p.id) AS events
  FROM suomi2050_private.editorial_proposals p JOIN suomi2050_private.preparation_sections s ON s.id=p.section_id
  WHERE (${member.role}<>'influencer' OR p.author_id=${member.user_id}) ORDER BY p.updated_at DESC LIMIT 200`;
  return result({proposals});
 }
 if(path==='/api/editorial/package'&&request.method==='GET'){
  if(member.role!=='admin')return failure('Administrator required',403);
  const id=url.searchParams.get('id');if(!isUUID(id))return failure('Invalid id');
  const [p]=await sql`SELECT p.id,p.section_id,p.base_version,p.base_fields,p.title,p.target,p.change_text,p.rationale,p.sources,p.state,s.project,s.title AS section_title,s.version AS current_version,s.fields AS current_fields,
  (SELECT note FROM suomi2050_private.editorial_events WHERE proposal_id=p.id AND action='approved') AS expert_note,
  (SELECT note FROM suomi2050_private.editorial_events WHERE proposal_id=p.id AND action='handoff') AS admin_note
  FROM suomi2050_private.editorial_proposals p JOIN suomi2050_private.preparation_sections s ON s.id=p.section_id
  WHERE p.id=${id}::uuid AND p.state IN ('handoff','completed')`;
  return p?result({proposal:p}):failure('Handoff not available',404);
 }
 if(request.method!=='POST')return failure('Not found',404);
 const b=await readJSON(request,120000);
 if(path==='/api/editorial'){
  if(!['influencer','expert'].includes(member.role))return failure('Author role required',403);
  if(!sectionId(b.section)||!valid(b.title,160)||!valid(b.target,500)||!valid(b.change,12000)||!valid(b.rationale,4000)||!valid(b.sources,4000,false))return failure('Invalid proposal');
  const [p]=await sql`INSERT INTO suomi2050_private.editorial_proposals(section_id,base_version,base_fields,author_id,title,target,change_text,rationale,sources)
  SELECT s.id,s.version,s.fields,${member.user_id},${b.title.trim()},${b.target.trim()},${b.change.trim()},${b.rationale.trim()},${b.sources.trim()}
  FROM suomi2050_private.preparation_sections s JOIN suomi2050_private.members m ON m.user_id=${member.user_id} AND m.role IN ('influencer','expert') WHERE s.id=${b.section} RETURNING id`;
  return p?result({id:p.id},201):failure('Section or permission unavailable',409);
 }
 if(!isUUID(b.id)||!valid(b.note,4000))return failure('Invalid event');
 let from,to;
 if(path==='/api/editorial/review'){
  if(member.role!=='expert'||!['approved','rejected'].includes(b.verdict))return failure('Expert required',403);
  from='review';to=b.verdict;
 }else if(path==='/api/editorial/handoff'){
  if(member.role!=='admin')return failure('Administrator required',403);
  from='approved';to='handoff';
 }else if(path==='/api/editorial/complete'){
  if(member.role!=='admin'||b.confirm!==true)return failure('Administrator confirmation required',403);
  from='handoff';to='completed';
 }else return failure('Not found',404);
 // State transition and audit event are atomic; the author's own review is always blocked.
 const [event]=await sql`WITH changed AS (
 UPDATE suomi2050_private.editorial_proposals p SET state=${to},updated_at=now()
 WHERE p.id=${b.id}::uuid AND p.state=${from}
 AND (${from}<>'review' OR p.author_id<>${member.user_id})
 AND EXISTS(SELECT 1 FROM suomi2050_private.members m WHERE m.user_id=${member.user_id} AND m.role=${member.role})
 RETURNING p.id
 ) INSERT INTO suomi2050_private.editorial_events(proposal_id,actor_id,actor_role,action,note)
 SELECT id,${member.user_id},${member.role},${to},${b.note.trim()} FROM changed RETURNING id`;
 return event?result({saved:true}):failure('State or permission conflict',409);
}
