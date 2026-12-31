import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {createWorkspaceHandler} from '../functions/tyotila.mjs';
test('Funding register: idempotent seed, deadlines and private read access',async()=>{
 const pg=new PGlite();
 try{
  for(const name of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql','006-funding-sources.sql','006-funding-sources.sql'])await pg.exec(await readFile(new URL('../migrations/'+name,import.meta.url),'utf8'));
  const sql=async(strings,...values)=>(await pg.query(strings.reduce((s,t,i)=>s+t+(i<values.length?'$'+(i+1):''),''),values)).rows;
  const handler=createWorkspaceHandler({env:{SUOMI2050_ADMIN_EMAIL:'admin@example.invalid'},makeSQL:()=>sql,authenticate:async req=>{const id=req.headers.get('authorization')?.replace('Bearer ','');return ['reader','admin'].includes(id)?{id,email:id+'@example.invalid',emailVerified:true}:null}});
  const req=(who,preview,method='GET',path='/api/funding-sources')=>handler(new Request('https://function.example'+path,{method,headers:{origin:'https://suomi2050.fi',...(who?{authorization:'Bearer '+who}:{}),...(preview?{'x-suomi2050-preview':preview}:{})}}));
  assert.equal((await req()).status,401);
  assert.equal((await req('invalid')).status,401);
  assert.equal((await req('admin','anonymous')).status,401);
  const response=await req('reader');assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
  const {sources}=await response.json();assert.equal(sources.length,20);
  assert.deepEqual(sources.filter(s=>s.deadline).map(s=>s.deadline),['2027-04-30','2027-12-01','2027-12-01','2027-12-01']);
  assert.ok(sources.filter(s=>s.opens_on).every(s=>s.opens_on==='2027-05-05'));
  assert.ok(sources.every(s=>!s.source_url||s.source_url.startsWith('https://')));
  for(const role of ['member','influencer','expert'])assert.equal((await req('admin',role)).status,200);
  assert.notEqual((await req('reader',null,'POST')).status,200);
  await pg.exec("UPDATE suomi2050_private.members SET role='revoked' WHERE user_id='reader'");
  assert.equal((await req('reader')).status,403);
 }finally{await pg.close();}
});
