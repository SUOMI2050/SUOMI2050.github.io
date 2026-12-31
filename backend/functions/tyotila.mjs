import {editorialRoute} from '../lib/editorial.mjs';
import {decisionRoute} from '../lib/decision-documents.mjs';
import {publishedSections,preparationProgress,preparationRoute} from '../lib/preparation.mjs';
import {questions,validQuestion} from '../lib/project-polls.mjs';
import {getSQL,identity,originAllowed,json,headers,preflight,readJSON,readBody,isUUID} from './shared.mjs';
import {membership,mayDiscuss,mayRead,mayWrite,listDrafts,createDraft,listMembers,changeRole,listInvitations,invite,revokeInvitation} from '../lib/workspace.mjs';
import {uploadFile,getFile} from './storage.mjs';
import {createRealtime,rawSql} from '@neon/realtime/server';
import {createGitHub} from '../lib/github.mjs';
export function createWorkspaceHandler({env=process.env,github=createGitHub({token:env.SUOMI2050_GITHUB_TOKEN}),makeSQL=getSQL,authenticate=identity,upload=uploadFile,download=getFile,seal=async (member)=>{
 const secret=env.APP_REALTIME_SECRET||env.NEON_REALTIME_SECRET;
 const realtimeUrl=env.APP_REALTIME_URL||env.NEON_REALTIME_URL;
 if(!secret||!realtimeUrl)throw Error('Realtime not configured');
 const r=createRealtime({secret,db:'neondb'});
 const query=rawSql('SELECT d.id,d.title,d.updated_at FROM suomi2050_private.drafts d JOIN suomi2050_private.members m ON m.user_id=$1 WHERE m.role IN (\'influencer\',\'expert\',\'admin\') ORDER BY d.updated_at DESC LIMIT 100',[member.user_id]);
 return {query:await r.seal({query}),url:realtimeUrl};
}}={}){
 let publicCache,publicPending;
 return async request=>{
  const reply=(value,status=200)=>json(request,value,status);const url=new URL(request.url),path=url.pathname.replace(/\/$/,'');
  if(!originAllowed(request))return reply({error:'Invalid origin'},403);
  if(request.method==='OPTIONS')return preflight(request);
  if(path==='/api/health'&&request.method==='GET')return reply({service:'tyotila',status:'ok'});
  if(path==='/api/public/published-preparation'&&request.method==='GET'){
   try{
    if(!publicCache||publicCache.until<Date.now()){
     publicPending??=publishedSections(makeSQL()).then(sections=>{publicCache={sections,until:Date.now()+30000};}).finally(()=>{publicPending=null;});
     await publicPending;
    }
    const h=headers(request);h.set('Cache-Control','public, max-age=30');
    return Response.json({sections:publicCache.sections},{headers:h});
   }catch{return reply({error:'Service unavailable'},503);}
  }
  if(!request.headers.has('authorization'))return reply({error:'Sign in required'},401);
  try{
   const sql=makeSQL(),user=await authenticate(request,sql,env);if(!user)return reply({error:'Sign in required'},401);
   let member=await membership(sql,user,env.SUOMI2050_ADMIN_EMAIL);if(!member)return reply({error:'Verified email required'},403);
   const preview=request.headers.get('x-suomi2050-preview');
   if(preview!==null){
    if(member.role!=='admin'||!['anonymous','member','influencer','expert'].includes(preview))return reply({error:'Invalid preview'},403);
    if(request.method!=='GET')return reply({error:'Preview is read-only'},403);
    if(preview==='anonymous')return reply({error:'Sign in required'},401);
    // A hypothetical participant has no personal votes, assignments, or messages.
    member={...member,role:preview,user_id:'__suomi2050_readonly_preview__',email:'Esimerkkikäyttäjä'};
   }
   if(path==='/api/workspace'&&request.method==='GET')return reply({role:member.role,email:member.email});
   if(path==='/api/interest'&&request.method==='POST'){
    if(member.role==='revoked')return reply({error:'Access revoked'},403);
    const b=await readJSON(request,16384);if(typeof b.body!=='string'||!b.body.trim()||b.body.trim().length>4000)return reply({error:'Invalid interest'},400);
    await sql`INSERT INTO suomi2050_private.interests(user_id,body) VALUES (${member.user_id},${b.body.trim()}) ON CONFLICT(user_id) DO UPDATE SET body=EXCLUDED.body,updated_at=now()`;
    return reply({saved:true});
   }
   if(path==='/api/interest'&&request.method==='GET'){
    if(member.role==='revoked')return reply({error:'Access revoked'},403);
    const [interest]=await sql`SELECT body FROM suomi2050_private.interests WHERE user_id=${member.user_id}`;return reply({interest:interest?.body??''});
   }
   if(path==='/api/interests'&&request.method==='GET'){
    if(member.role!=='admin')return reply({error:'Administrator required'},403);
    return reply({interests:await sql`SELECT m.email,i.body,i.updated_at FROM suomi2050_private.interests i JOIN suomi2050_private.members m ON m.user_id=i.user_id ORDER BY i.updated_at DESC LIMIT 200`});
   }
   if(path==='/api/invitations'&&request.method==='GET'){
    if(member.role!=='admin')return reply({error:'Administrator required'},403);
    return reply({invitations:await listInvitations(sql)});
   }
   if(path==='/api/invitations'&&request.method==='POST'){
    if(member.role!=='admin')return reply({error:'Administrator required'},403);
    const row=await invite(sql,member,await readJSON(request,8192));return row?reply({invitation:row},201):reply({error:'Invalid invitation'},400);
   }
   if(path==='/api/invitations/revoke'&&request.method==='POST'){
    if(member.role!=='admin')return reply({error:'Administrator required'},403);
    const row=await revokeInvitation(sql,member,await readJSON(request,8192));return row?reply({removed:row.email}):reply({error:'Invitation not found'},404);
   }
   // Äänestys ja keskustelu: kaikki vahvistetulla sähköpostilla kirjautuneet, ei hyväksyntää.
   if(!mayDiscuss(member))return reply({error:'Access revoked'},403);
   if(path==='/api/editorial'||path.startsWith('/api/editorial/')){const r=await editorialRoute(sql,member,request,url,readJSON,{github});return reply(r.body,r.status);}
   if(path==='/api/decision-documents'||path.startsWith('/api/decision-documents/')){const r=await decisionRoute(sql,member,request,url,readJSON);return reply(r.body,r.status);}
   if(path==='/api/funding-sources'&&request.method==='GET'){
    const sources=await sql`SELECT id,name,kind,projects,stage,fit,applicant,source_url,amount,opens_on::text,deadline::text,date_note,scope,status,checked_on::text,owner_note FROM suomi2050_private.funding_sources ORDER BY deadline ASC NULLS LAST,name`;
    return reply({sources});
   }
   if(path==='/api/preparation/progress'&&request.method==='GET')return reply({sections:await preparationProgress(sql)});
   if(path==='/api/project-polls'&&request.method==='GET'){
    const counts=await sql`SELECT question_id,choice,count(*)::int AS count FROM suomi2050_private.project_votes GROUP BY question_id,choice`;
    const own=await sql`SELECT question_id,choice FROM suomi2050_private.project_votes WHERE user_id=${member.user_id}`;
    return reply({questions,counts,own});
   }
   if(path==='/api/project-votes'&&request.method==='POST'){
    const b=await readJSON(request,8192);
    if(!validQuestion(b.question)||!['support','oppose','abstain'].includes(b.choice))return reply({error:'Invalid vote'},400);
    const [vote]=await sql`INSERT INTO suomi2050_private.project_votes(question_id,user_id,choice) VALUES (${b.question},${member.user_id},${b.choice}) ON CONFLICT(question_id,user_id) DO UPDATE SET choice=EXCLUDED.choice,updated_at=now() RETURNING question_id,choice`;
    return reply({vote});
   }
   if(path==='/api/project-comments'&&request.method==='GET'){
    const q=url.searchParams.get('question');if(!validQuestion(q))return reply({error:'Invalid question'},400);
    return reply({comments:await sql`SELECT c.body,c.created_at,m.role FROM suomi2050_private.project_comments c JOIN suomi2050_private.members m ON m.user_id=c.user_id WHERE c.question_id=${q} ORDER BY c.created_at DESC LIMIT 100`});
   }
   if(path==='/api/project-comments'&&request.method==='POST'){
    const b=await readJSON(request,16384);if(!validQuestion(b.question)||typeof b.body!=='string'||!b.body.trim()||b.body.trim().length>4000)return reply({error:'Invalid comment'},400);
    const [comment]=await sql`INSERT INTO suomi2050_private.project_comments(question_id,user_id,body) VALUES (${b.question},${member.user_id},${b.body.trim()}) RETURNING body,created_at`;return reply({comment:{...comment,role:member.role}},201);
   }
   // Luonnokset ja PDF-aineistot: vaikuttajat, kutsutut asiantuntijat ja päättäjät sekä ylläpitäjä.
   if(!mayRead(member))return reply({error:'Influencer or invited expert role required'},403);

   if(path==='/api/preparation'||path.startsWith('/api/preparation/')){const r=await preparationRoute(sql,member,request,url,readJSON);if(r){if(request.method==='POST'&&r.status<300)publicCache=null;return reply(r.body,r.status);}}
   if(path==='/api/drafts'&&request.method==='GET')return reply({drafts:await listDrafts(sql)});
   if(path==='/api/drafts'&&request.method==='POST'){
    if(!mayWrite(member))return reply({error:'Writing permission required'},403);
    const draft=await createDraft(sql,member,await readJSON(request));return draft?reply({draft},201):reply({error:'Invalid draft'},400);
   }
   if(path==='/api/members'&&request.method==='GET')return member.role==='admin'?reply({members:await listMembers(sql)}):reply({error:'Administrator required'},403);
   if(path==='/api/members/role'&&request.method==='POST'){
    if(member.role!=='admin')return reply({error:'Administrator required'},403);
    const changed=await changeRole(sql,member,await readJSON(request,8192));return changed?reply({member:changed}):reply({error:'Invalid role change'},400);
   }
   if(path==='/api/comments'&&request.method==='GET'){
    const draft=url.searchParams.get('draft');if(!isUUID(draft))return reply({error:'Invalid draft'},400);
    return reply({comments:await sql`SELECT c.id,c.body,c.created_at,m.role FROM suomi2050_private.comments c JOIN suomi2050_private.members m ON m.user_id=c.author_id WHERE c.draft_id=${draft}::uuid ORDER BY c.created_at DESC LIMIT 100`});
   }
   if(path==='/api/comments'&&request.method==='POST'){
    const b=await readJSON(request,8192);if(!isUUID(b.draft)||typeof b.body!=='string'||!b.body.trim()||b.body.length>4000)return reply({error:'Invalid comment'},400);
    const [comment]=await sql`INSERT INTO suomi2050_private.comments(draft_id,author_id,body) SELECT id,${member.user_id},${b.body.trim()} FROM suomi2050_private.drafts WHERE id=${b.draft}::uuid RETURNING id,body,created_at`;return comment?reply({comment},201):reply({error:'Draft not found'},404);
   }
   if(path==='/api/votes'&&request.method==='GET'){
    const draft=url.searchParams.get('draft');if(!isUUID(draft))return reply({error:'Invalid draft'},400);
    return reply({votes:await sql`SELECT choice,count(*)::int AS count FROM suomi2050_private.votes WHERE draft_id=${draft}::uuid GROUP BY choice`});
   }
   if(path==='/api/votes'&&request.method==='POST'){
    const b=await readJSON(request,8192);if(!isUUID(b.draft)||!['support','oppose','abstain'].includes(b.choice))return reply({error:'Invalid vote'},400);
    const [vote]=await sql`INSERT INTO suomi2050_private.votes(draft_id,user_id,choice) SELECT id,${member.user_id},${b.choice} FROM suomi2050_private.drafts WHERE id=${b.draft}::uuid ON CONFLICT(draft_id,user_id) DO UPDATE SET choice=EXCLUDED.choice RETURNING choice`;return vote?reply({vote}):reply({error:'Draft not found'},404);
   }
   if(path==='/api/drafts/approve'&&request.method==='POST'){
    if(member.role!=='admin')return reply({error:'Administrator required'},403);
    const b=await readJSON(request,8192);if(!isUUID(b.draft)||typeof b.approved!=='boolean')return reply({error:'Invalid decision'},400);
    const [decision]=await sql`UPDATE suomi2050_private.drafts SET approved=${b.approved},updated_at=now() WHERE id=${b.draft}::uuid RETURNING id,approved`;return decision?reply({decision}):reply({error:'Draft not found'},404);
   }
   if(path==='/api/files'&&request.method==='GET')return reply({files:await sql`SELECT id,title,size_bytes,created_at FROM suomi2050_private.files ORDER BY created_at DESC LIMIT 100`});
   if(path==='/api/files'&&request.method==='POST'){
    if(!mayWrite(member))return reply({error:'Writing permission required'},403);
    if(request.headers.get('content-type')!=='application/pdf')return reply({error:'Only PDF files'},415);
    const file=await upload(sql,member,await readBody(request,10*1024*1024),url.searchParams.get('title'));return file?reply({file},201):reply({error:'Invalid file'},400);
   }
   if(path==='/api/files/download'&&request.method==='GET'){
    const id=url.searchParams.get('id');if(!isUUID(id))return reply({error:'Invalid file'},400);
    const stream=await download(sql,id);if(!stream)return reply({error:'File not found'},404);
    const h=headers(request);h.set('Content-Type','application/pdf');h.set('Content-Disposition','attachment; filename="aineisto.pdf"');h.set('Content-Security-Policy',"sandbox");return new Response(stream,{headers:h});
   }
   if(path==='/api/drafts/live'&&request.method==='POST')return reply(await seal(member));
   return reply({error:'Not found'},404);
  }catch{return reply({error:'Service unavailable'},503);}
 };
}
export default {fetch:createWorkspaceHandler()};
