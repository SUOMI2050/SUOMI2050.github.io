import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {createWorkspaceHandler} from '../functions/tyotila.mjs';
import {sanitizeInline,checkChange,findBlocks,replaceBlock,wordDiff,pagePath,safeHref} from '../lib/editable.mjs';
import {createGitHub} from '../lib/github.mjs';
const PAGE=`<!doctype html><html><body><nav><p>Valikko</p></nav><main><h2 data-edit="eaaaaaa1">Otsikko</h2><p data-edit="ebbbbbb2">Alueella asuu 1 200 ihmistä ja <a href="x.html" class="more">lisätietoa</a>.</p><figure><p>Kaavio 5</p></figure></main></body></html>`;
test('Sanitizer keeps only strong, em, links and line breaks',()=>{
 const r=sanitizeInline('<b>Vahva</b> <i>kursiivi</i> <span style="x">teksti</span><img src=x onerror=alert(1)><script>alert(2)</script> <a href="javascript:alert(3)">paha</a> <a href="https://suomi2050.fi" onclick="x">hyvä</a>');
 assert.equal(r.html,'<strong>Vahva</strong> <em>kursiivi</em> teksti paha <a href="https://suomi2050.fi">hyvä</a>');
 assert.equal(safeHref('data:text/html,x'),null);assert.equal(safeHref('//evil.example'),null);assert.equal(safeHref('../alueet/'),'../alueet/');
 assert.equal(sanitizeInline('<a href="https://a.fi">a<a href="https://b.fi">b</a></a>').html,'<a href="https://a.fi">ab</a>');
});
test('Numbers are locked and unchanged text is rejected',()=>{
 const before='Alueella asuu 1 200 ihmistä ja <a href="x.html" class="more">lisätietoa</a>.';
 assert.equal(checkChange(before,'Alueella asuu 1 300 ihmistä ja <a href="x.html">lisätietoa</a>.').error,'Numbers locked');
 assert.equal(checkChange(before,before).error,'No change');
 const ok=checkChange(before,'Seudulla asuu 1 200 asukasta ja <a href="x.html">lisätietoa</a>.');
 assert.equal(ok.after.html,'Seudulla asuu 1 200 asukasta ja <a href="x.html" class="more">lisätietoa</a>.');
 assert.deepEqual(wordDiff('a b','a c').map(d=>d.type),['same','del','ins']);
});
test('Blocks are found and replaced without touching other markup',()=>{
 const blocks=findBlocks(PAGE);assert.deepEqual(blocks.map(b=>b.id),['eaaaaaa1','ebbbbbb2']);
 const next=replaceBlock(PAGE,'eaaaaaa1','Uusi otsikko');assert.equal(next,PAGE.replace('>Otsikko<','>Uusi otsikko<'));
 assert.equal(pagePath('/karkihankkeet/'),'karkihankkeet/index.html');assert.equal(pagePath('/valmistelu/'),null);assert.equal(pagePath('/karkihankkeet/../tyotila/x.html'),null);
});
function fakeGitHub(state){
 return {configured:true,
  async readPage(page){if(page!=='karkihankkeet/testi.html')throw Error('404');return {html:state.html,sha:'s'};},
  async openPullRequest(p){const b=findBlocks(state.html).find(x=>x.id===p.blockId);if(b.inner!==p.beforeHtml){const e=Error();e.code='conflict';throw e;}state.pr={...p};return {number:7,url:'https://github.com/SUOMI2050/SUOMI2050.github.io/pull/7'};},
  async merged(){return state.merged;}};
}
test('Inline proposal: source-based before text, expert diff review, pull request and merge-gated completion',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql','008-editorial-workflow.sql','009-inline-editing.sql','009-inline-editing.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const sql=async(strings,...values)=>(await pg.query(strings.reduce((s,t,i)=>s+t+(i<values.length?'$'+(i+1):''),''),values)).rows;
 const users=Object.fromEntries(['admin','member','author','expert'].map(id=>[id,{id,email:id+'@example.invalid',emailVerified:true}]));
 const state={html:PAGE,merged:false};
 const ws=createWorkspaceHandler({env:{SUOMI2050_ADMIN_EMAIL:users.admin.email},github:fakeGitHub(state),makeSQL:()=>sql,authenticate:async r=>users[r.headers.get('authorization')?.replace('Bearer ','')]??null});
 const req=(path,who,body)=>ws(new Request('https://function.example'+path,{method:body===undefined?'GET':'POST',headers:{origin:'https://suomi2050.fi',...(who?{authorization:'Bearer '+who}:{}),...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)}));
 for(const u of Object.keys(users))await req('/api/workspace',u);
 for(const [u,role] of [['author','influencer'],['expert','expert']])assert.equal((await req('/api/members/role','admin',{userId:u,role})).status,200);
 const base={page:'karkihankkeet/testi.html',block:'ebbbbbb2',rationale:'Selkeämpi',sources:''};
 assert.equal((await req('/api/editorial/block','member',{...base,after:'x'})).status,403);
 assert.equal((await req('/api/editorial/block','admin',{...base,after:'x'})).status,403);
 assert.equal((await req('/api/editorial/block','author',{...base,page:'valmistelu/index.html',after:'x'})).status,400);
 assert.equal((await req('/api/editorial/block','author',{...base,block:'ezzzzzz9',after:'x'})).status,409);
 assert.equal((await req('/api/editorial/block','author',{...base,after:'Alueella asuu 9 ihmistä.'})).status,422);
 const created=await req('/api/editorial/block','author',{...base,after:'Seudulla asuu 1 200 asukasta ja <a href="x.html">lisätietoa</a>.<script>x</script>'});
 assert.equal(created.status,201);const {id}=await created.json();
 const [own]=(await (await req('/api/editorial','author')).json()).proposals;
 assert.equal(own.kind,'block');assert.equal(own.before_html,'Alueella asuu 1 200 ihmistä ja <a href="x.html" class="more">lisätietoa</a>.');
 assert.equal(own.after_html,'Seudulla asuu 1 200 asukasta ja <a href="x.html" class="more">lisätietoa</a>.');
 assert.equal((await req('/api/editorial/pull-request','admin',{id,note:'PR'})).status,409);
 assert.equal((await req('/api/editorial/review','expert',{id,verdict:'approved',note:'Selkeä'})).status,200);
 assert.equal((await req('/api/editorial/pull-request','expert',{id,note:'PR'})).status,403);
 state.html=PAGE.replace('1 200 ihmistä','1 200 asukasta');
 assert.equal((await req('/api/editorial/pull-request','admin',{id,note:'PR'})).status,409);
 state.html=PAGE;
 const pr=await req('/api/editorial/pull-request','admin',{id,note:'Tarkista tyyli'});assert.equal(pr.status,200);
 assert.equal(state.pr.afterHtml,own.after_html);assert.match(state.pr.body,/Selkeä/);
 assert.equal((await req('/api/editorial/complete','admin',{id,note:'Valmis',confirm:true})).status,409);
 state.merged=true;
 assert.equal((await req('/api/editorial/complete','admin',{id,note:'Yhdistetty',confirm:true})).status,200);
 const [done]=(await (await req('/api/editorial','author')).json()).proposals;
 assert.equal(done.state,'completed');assert.equal(done.pr_url,'https://github.com/SUOMI2050/SUOMI2050.github.io/pull/7');
 assert.deepEqual(done.events.map(e=>e.action),['approved','pull_request','completed']);
 await pg.close();
});
test('GitHub client refuses to write without a token and detects changed source',async()=>{
 const calls=[];const fetchImpl=async(url,o={})=>{calls.push([o.method??'GET',url]);
  if(url.includes('raw.githubusercontent.com'))return new Response(PAGE);
  if(url.endsWith('/git/ref/heads/main'))return Response.json({object:{sha:'abc'}});
  if(url.includes('/contents/')&&(o.method??'GET')==='GET')return Response.json({type:'file',content:Buffer.from(PAGE).toString('base64'),sha:'f1'});
  if(url.endsWith('/git/refs'))return Response.json({},{status:201});
  if(url.includes('/contents/'))return Response.json({});
  if(url.endsWith('/pulls'))return Response.json({number:3,html_url:'https://github.com/SUOMI2050/SUOMI2050.github.io/pull/3'});
  return new Response('{}',{status:404});};
 const anon=createGitHub({fetchImpl});assert.equal(anon.configured,false);assert.equal((await anon.readPage('index.html')).html,PAGE);
 await assert.rejects(anon.openPullRequest({}),e=>e.code==='not_configured');
 const gh=createGitHub({token:'t',fetchImpl});
 await assert.rejects(gh.openPullRequest({id:'12345678-aaaa',page:'index.html',blockId:'eaaaaaa1',beforeHtml:'Vanha',afterHtml:'Uusi',title:'T',body:'B'}),e=>e.code==='conflict');
 const r=await gh.openPullRequest({id:'12345678-aaaa',page:'index.html',blockId:'eaaaaaa1',beforeHtml:'Otsikko',afterHtml:'Uusi',title:'T',body:'B'});
 assert.equal(r.number,3);assert.ok(calls.some(([m,u])=>m==='PUT'&&u.endsWith('/contents/index.html')));
});
