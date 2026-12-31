import {createHash} from 'node:crypto';
import {PROJECTS,FIELDS,calculate} from '../../tyotila/scenario-model.mjs';
import funding from '../../karkihankkeet/data/rahoitusmallit.json' with {type:'json'};
const canReview=m=>['expert','admin'].includes(m?.role);
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const clean=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():null;
export function snapshot(body){
 const p=Object.hasOwn(PROJECTS,body?.project)?PROJECTS[body.project]:null;
 const title=clean(body?.title,160),note=clean(body?.note??'',4000);
 if(!p||!title||note===null||!body.scenario||typeof body.scenario!=='object')return null;
 const actions=funding.projects.find(x=>x.id===p.id).actions;
 const s=Object.fromEntries(Object.keys(FIELDS).map(k=>[k,body.scenario[k]]));
 s.pilot=body.scenario.pilot;
 if(!Array.isArray(s.pilot)||s.pilot.length!==actions.length||s.pilot.some(v=>!Number.isFinite(v)||v<0||v>20))return null;
 let results;try{results=calculate(s);}catch{return null;}
 return {modelVersion:1,project:body.project,projectName:p.name,title,note,assumptions:Object.entries(FIELDS).map(([k,v])=>({key:k,label:v[0],value:s[k],unit:v[4]})),pilots:actions.map((a,i)=>({label:a.title,value:s.pilot[i],original:a.cost})),results,sourceDate:funding.updated};
}
function canonical(x){return Array.isArray(x)?'['+x.map(canonical).join(',')+']':x!==null&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);}
export const fingerprint=s=>createHash('sha256').update(canonical(s)).digest('hex');
export async function decisionRoute(sql,member,request,url,readJSON){
 const path=url.pathname.replace(/\/$/,'');
 if(!canReview(member))return {status:403,body:{error:'Expert or administrator required'}};
 const ok=(body,status=200)=>({status,body});
 if(path==='/api/decision-documents'&&request.method==='GET'){
  const project=url.searchParams.get('project');if(!Object.hasOwn(PROJECTS,project))return ok({error:'Invalid project'},400);
  const documents=await sql`SELECT id,created_at,project,fingerprint,snapshot->>'title' AS title FROM suomi2050_private.decision_documents WHERE project=${project} ORDER BY created_at DESC LIMIT 50`;
  return ok({documents});
 }
 if(path==='/api/decision-documents'&&request.method==='POST'){
  const s=snapshot(await readJSON(request,24000));if(!s)return ok({error:'Invalid scenario'},400);
  const [document]=await sql`INSERT INTO suomi2050_private.decision_documents(created_by,project,snapshot,fingerprint) SELECT user_id,${s.project},${JSON.stringify(s)}::jsonb,${fingerprint(s)} FROM suomi2050_private.members WHERE user_id=${member.user_id} AND role IN ('expert','admin') RETURNING id,created_at,project,snapshot,fingerprint`;
  return document?ok({document},201):ok({error:'Access denied'},403);
 }
 if(path==='/api/decision-documents/detail'&&request.method==='GET'){
  const id=url.searchParams.get('id');if(!uuid(id))return ok({error:'Invalid document'},400);
  const [document]=await sql`SELECT id,created_at,project,snapshot,fingerprint FROM suomi2050_private.decision_documents WHERE id=${id}::uuid`;
  if(!document)return ok({error:'Not found'},404);
  if(fingerprint(document.snapshot)!==document.fingerprint)return ok({error:'Integrity check failed'},409);
  const reviews=await sql`SELECT id,reviewer_email,reviewer_role,choice,note,created_at FROM suomi2050_private.decision_reviews WHERE document_id=${id}::uuid ORDER BY created_at DESC,id DESC LIMIT 200`;
  return ok({document,reviews:reviews.reverse()});
 }
 if(path==='/api/decision-documents/review'&&request.method==='POST'){
  const b=await readJSON(request,10000),note=clean(b?.note??'',2000);
  if(!uuid(b?.id)||!['support','revise','oppose','withdraw'].includes(b.choice)||note===null||typeof b.fingerprint!=='string'||!(/^[a-f0-9]{64}$/).test(b.fingerprint)||b.confirm!==true)return ok({error:'Invalid review'},400);
  const [doc]=await sql`SELECT snapshot,fingerprint FROM suomi2050_private.decision_documents WHERE id=${b.id}::uuid`;
  if(!doc||doc.fingerprint!==b.fingerprint||fingerprint(doc.snapshot)!==doc.fingerprint)return ok({error:'Document mismatch'},409);
  const [review]=await sql`INSERT INTO suomi2050_private.decision_reviews(document_id,reviewer_id,reviewer_email,reviewer_role,choice,note) SELECT d.id,m.user_id,m.email,m.role,${b.choice},${note} FROM suomi2050_private.decision_documents d JOIN suomi2050_private.members m ON m.user_id=${member.user_id} WHERE d.id=${b.id}::uuid AND d.fingerprint=${b.fingerprint} AND m.role IN ('expert','admin') RETURNING id,choice,created_at`;
  return review?ok({review},201):ok({error:'Access denied'},403);
 }
 return ok({error:'Not found'},404);
}
