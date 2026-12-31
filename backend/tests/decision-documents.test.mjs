import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {createWorkspaceHandler} from '../functions/tyotila.mjs';
import {baseline} from '../../tyotila/scenario-model.mjs';
import funding from '../../karkihankkeet/data/rahoitusmallit.json' with {type:'json'};
test('Decision document: immutable scenario, private review, preview and role restrictions',async()=>{
 const pg=new PGlite();
 try{
  for(const name of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql','006-funding-sources.sql','007-decision-documents.sql','007-decision-documents.sql'])await pg.exec(await readFile(new URL('../migrations/'+name,import.meta.url),'utf8'));
  const sql=async(strings,...values)=>(await pg.query(strings.reduce((s,t,i)=>s+t+(i<values.length?'$'+(i+1):''),''),values)).rows;
  const handler=createWorkspaceHandler({env:{SUOMI2050_ADMIN_EMAIL:'admin@example.invalid'},makeSQL:()=>sql,authenticate:async req=>{const id=req.headers.get('authorization')?.replace('Bearer ','');return ['reader','expert','admin'].includes(id)?{id,email:id+'@example.invalid',emailVerified:true}:null}});
  const req=(who,path,body,preview)=>handler(new Request('https://function.example'+path,{method:body===undefined?'GET':'POST',headers:{origin:'https://suomi2050.fi',...(who?{authorization:'Bearer '+who}:{}),...(preview?{'x-suomi2050-preview':preview}:{}),...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)}));
  const route='/api/decision-documents',project='jarvi-suomi',scenario=baseline(project,funding.projects.find(x=>x.id==='etela-savo').actions);
  const input={project,title:'Testi',note:'Lähde',scenario};
  assert.equal((await req(null,route+'?project='+project)).status,401);
  assert.equal((await req('reader',route,input)).status,403);
  await req('expert','/api/workspace');await sql`UPDATE suomi2050_private.members SET role='expert' WHERE user_id='expert'`;
  assert.equal((await req('admin',route,input,'expert')).status,403);
  const created=await req('expert',route,input);assert.equal(created.status,201);
  const {document:d}=await created.json();assert.equal(d.snapshot.results.investment,15);assert.equal(d.fingerprint.length,64);
  scenario.facility=99;
  const read=await req('expert',route+'/detail?id='+d.id);assert.equal(read.status,200);assert.equal((await read.json()).document.snapshot.results.investment,15);
  assert.equal((await req('reader',route+'/detail?id='+d.id)).status,403);
  const review={id:d.id,fingerprint:d.fingerprint,choice:'support',note:'Jatkoon',confirm:true};
  assert.equal((await req('expert',route+'/review',{...review,fingerprint:'0'.repeat(64)})).status,409);
  assert.equal((await req('expert',route+'/review',{...review,confirm:false})).status,400);
  assert.equal((await req('expert',route+'/review',review)).status,201);
  assert.equal((await req('admin',route+'/review',review,'expert')).status,403);
  const details=await (await req('admin',route+'/detail?id='+d.id)).json();
  assert.equal(details.reviews[0].reviewer_email,'expert@example.invalid');assert.equal(details.document.fingerprint,d.fingerprint);
  assert.equal((await req('expert',route+'/review',{...review,choice:'withdraw'})).status,201);
  assert.equal((await req('expert',route,{...input,scenario:{...scenario,pilot:[1000]}})).status,400);
  await sql`UPDATE suomi2050_private.members SET role='revoked' WHERE user_id='expert'`;
  assert.equal((await req('expert',route+'/review',review)).status,403);
 }finally{await pg.close();}
});
